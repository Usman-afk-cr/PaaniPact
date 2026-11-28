import { env } from '../config/env';
import { ApiError } from '../api/apiClient';
import { emitDataChange } from '../api/dataEvents';

/**
 * mockDb – a tiny in-browser "database" used while the real backend is not available.
 *
 * - Seed data comes from files in src/mock/data/.
 * - Every collection is ONE shared source of truth for all roles (farmer, owner, admin),
 *   saved to localStorage so changes survive a refresh.
 * - Every save announces a data change (dataEvents.js) so open screens refresh.
 * - Changes made in another browser tab are picked up through the "storage" event.
 * - Calls go through `simulateRequest`, which adds a fake network delay and can randomly fail
 *   (VITE_MOCK_FAILURE_RATE) – this keeps loading/error states realistic.
 *
 * Nothing outside src/api/*Service.js (and src/mock/*) should import this file.
 */

const STORAGE_PREFIX = 'paanipact-mock:';
const DATA_VERSION = '2'; // bump when seed data structure changes → old saved data is discarded
const VERSION_KEY = `${STORAGE_PREFIX}__version`;

const clone = (value) => (value === undefined ? value : structuredClone(value));
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Discard saved data from an older version of the app (e.g. before roles were added).
try {
  if (localStorage.getItem(VERSION_KEY) !== DATA_VERSION) {
    Object.keys(localStorage)
      .filter((key) => key.startsWith(STORAGE_PREFIX))
      .forEach((key) => localStorage.removeItem(key));
    localStorage.setItem(VERSION_KEY, DATA_VERSION);
  }
} catch {
  /* storage unavailable */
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
    // Storage full or disabled – the app keeps working in memory for this session.
  }
}

/** In-memory caches, so another tab's change can invalidate them. name → reset() */
const caches = new Map();

window.addEventListener('storage', (event) => {
  if (!event.key?.startsWith(STORAGE_PREFIX)) return;
  const name = event.key.slice(STORAGE_PREFIX.length);
  caches.get(name)?.();
  emitDataChange(name);
});

/** Error with a translation key, so the UI can show it in Urdu or English. */
export function mockError(i18nKey, status = 400, i18nValues) {
  const error = new ApiError(i18nKey, { status });
  error.i18nKey = i18nKey;
  error.i18nValues = i18nValues;
  return error;
}

/** Wraps a mock operation so it behaves like a real network call. */
export async function simulateRequest(operation) {
  await wait(env.mockDelay + Math.random() * env.mockDelay * 0.4);
  if (Math.random() < env.mockFailureRate) throw mockError('errors.network', 503);
  return clone(operation());
}

export function generateId(prefix = 'id') {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

/** Next readable sequential ID, e.g. nextSequentialId(list, 'TW-', 3) → "TW-009". */
export function nextSequentialId(list, prefix, pad = 3) {
  const max = list.reduce((highest, item) => {
    const n = Number(String(item.id).replace(prefix, ''));
    return Number.isFinite(n) && n > highest ? n : highest;
  }, 0);
  return `${prefix}${String(max + 1).padStart(pad, '0')}`;
}

/**
 * A list of records with basic CRUD.
 * @param {string} name   storage key (also the data-change channel name)
 * @param {Array}  seed   initial records
 */
export function createCollection(name, seed) {
  let items = null;
  caches.set(name, () => (items = null));

  const load = () => {
    if (!items) items = readStorage(name) ?? clone(seed);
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
      if (!item) throw mockError('errors.notFound', 404);
      return item;
    },
    /** Adds a record. Pass `id` in data to use a custom ID. */
    create(data, idPrefix = name) {
      const now = new Date().toISOString();
      const record = { createdAt: now, ...data, id: data.id ?? generateId(idPrefix) };
      load().unshift(record);
      save();
      return record;
    },
    update(id, changes) {
      const list = load();
      const index = list.findIndex((record) => record.id === id);
      if (index === -1) throw mockError('errors.notFound', 404);
      list[index] = { ...list[index], ...changes, id, updatedAt: new Date().toISOString() };
      save();
      return list[index];
    },
    remove(id) {
      const list = load();
      const index = list.findIndex((record) => record.id === id);
      if (index === -1) throw mockError('errors.notFound', 404);
      const [removed] = list.splice(index, 1);
      save();
      return removed;
    },
  };
}

/** A single object (irrigation status …) that can be read and patched. */
export function createDocument(name, seed) {
  let doc = null;
  caches.set(name, () => (doc = null));
  const load = () => {
    if (!doc) doc = readStorage(name) ?? clone(seed);
    return doc;
  };
  return {
    get: () => load(),
    update(changes) {
      doc = { ...load(), ...changes };
      writeStorage(name, doc);
      emitDataChange(name);
      return doc;
    },
  };
}

/** Clears every saved mock change (the page should reload afterwards). */
export function resetAllMockData() {
  Object.keys(localStorage)
    .filter((key) => key.startsWith(STORAGE_PREFIX) && key !== VERSION_KEY)
    .forEach((key) => localStorage.removeItem(key));
}
