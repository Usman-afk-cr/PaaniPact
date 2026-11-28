import { env } from '../config/env';
import { ApiError } from '../services/api';
import { emitDataChange } from '../services/dataEvents';

/**
 * mockDb – a tiny in-browser database used while the FastAPI backend is unavailable.
 *
 * - Seed data comes from the files in src/mocks/.
 * - Each collection is ONE shared source of truth for every role, saved to localStorage,
 *   so an owner's change is immediately visible to farmers (and survives a refresh).
 * - Every save announces a data change (services/dataEvents.js) so open screens refresh,
 *   including screens in other browser tabs (via the "storage" event).
 * - `simulateRequest` adds a small fake network delay (and optional random failures).
 *
 * Only files in src/services/mock/ and src/mocks/ use this module.
 */

const STORAGE_PREFIX = 'paanipact-mock:';
const DATA_VERSION = '3'; // bump when the seed structure changes → old saved data is discarded
const VERSION_KEY = `${STORAGE_PREFIX}__version`;

const clone = (value) => (value === undefined ? value : structuredClone(value));
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

try {
  if (localStorage.getItem(VERSION_KEY) !== DATA_VERSION) {
    Object.keys(localStorage)
      .filter((key) => key.startsWith(STORAGE_PREFIX))
      .forEach((key) => localStorage.removeItem(key));
    localStorage.setItem(VERSION_KEY, DATA_VERSION);
  }
} catch {
  /* storage unavailable – everything still works in memory */
}

function readStorage(key) {
  try {
    const raw = localStorage.getItem(STORAGE_PREFIX + key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(value));
  } catch {
    /* storage full – keep working in memory */
  }
}

const caches = new Map();

window.addEventListener('storage', (event) => {
  if (!event.key?.startsWith(STORAGE_PREFIX)) return;
  const name = event.key.slice(STORAGE_PREFIX.length);
  caches.get(name)?.();
  emitDataChange(name);
});

/** An error shaped like an API error, with an HTTP-like status. */
export const mockError = (message, status = 400) => new ApiError(message, { status });

/** Wraps a mock operation so it behaves like a network call. */
export async function simulateRequest(operation) {
  await wait(env.mockDelay + Math.random() * env.mockDelay * 0.4);
  if (Math.random() < env.mockFailureRate) throw mockError('Simulated network error (mock mode). Please try again.', 503);
  return clone(operation());
}

export const generateId = (prefix = 'id') => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

/** Next readable sequential id, e.g. nextSequentialId(list, 'BK-', 4) → "BK-1009". */
export function nextSequentialId(list, prefix, pad = 3) {
  const max = list.reduce((highest, item) => {
    const n = Number(String(item.id).replace(prefix, ''));
    return Number.isFinite(n) && n > highest ? n : highest;
  }, 0);
  return `${prefix}${String(max + 1).padStart(pad, '0')}`;
}

/** A list of records with CRUD helpers. `name` is also the data-change channel. */
export function createCollection(name, seed) {
  let items = null;
  caches.set(name, () => (items = null));
  const load = () => {
    if (!items) items = readStorage(name) ?? clone(typeof seed === 'function' ? seed() : seed);
    return items;
  };
  const save = () => {
    writeStorage(name, items);
    emitDataChange(name);
  };

  return {
    name,
    all: () => load(),
    find: (predicate) => load().find(predicate),
    filter: (predicate) => load().filter(predicate),
    getById(id) {
      const item = load().find((record) => record.id === id);
      if (!item) throw mockError('Record not found.', 404);
      return item;
    },
    create(data, idPrefix = name) {
      const record = { createdAt: new Date().toISOString(), ...data, id: data.id ?? generateId(idPrefix) };
      load().unshift(record);
      save();
      return record;
    },
    createMany(records) {
      load().unshift(...records);
      save();
      return records;
    },
    update(id, changes) {
      const list = load();
      const index = list.findIndex((record) => record.id === id);
      if (index === -1) throw mockError('Record not found.', 404);
      list[index] = { ...list[index], ...changes, id, updatedAt: new Date().toISOString() };
      save();
      return list[index];
    },
    remove(id) {
      const list = load();
      const index = list.findIndex((record) => record.id === id);
      if (index === -1) throw mockError('Record not found.', 404);
      const [removed] = list.splice(index, 1);
      save();
      return removed;
    },
  };
}

/** Clears every saved mock change (reload the page afterwards). */
export function resetAllMockData() {
  Object.keys(localStorage)
    .filter((key) => key.startsWith(STORAGE_PREFIX) && key !== VERSION_KEY)
    .forEach((key) => localStorage.removeItem(key));
}
