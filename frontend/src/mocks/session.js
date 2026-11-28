import { db } from './store';
import { generateId, mockError } from './mockDb';

/**
 * Mock login session.
 *
 * The logged-in user id is kept per browser tab (sessionStorage), so a farmer tab and an owner
 * tab can be open side by side during a demo. "Remember me" also stores it in localStorage so
 * new tabs start logged in.
 */
const KEY = 'paanipact-mock-session';

const read = (storage) => {
  try {
    return storage.getItem(KEY);
  } catch {
    return null;
  }
};

export const mockSession = {
  get: () => read(sessionStorage) ?? read(localStorage),
  set(userId, remember) {
    try {
      sessionStorage.setItem(KEY, userId);
      if (remember) localStorage.setItem(KEY, userId);
      else localStorage.removeItem(KEY);
    } catch {
      /* ignore */
    }
  },
  clear() {
    try {
      sessionStorage.removeItem(KEY);
      localStorage.removeItem(KEY);
    } catch {
      /* ignore */
    }
  },
};

/** The user record without the password. */
export function publicUser(user) {
  if (!user) return null;
  const { password: _password, ...rest } = user;
  return rest;
}

/** The logged-in user (full record) or a 401 error. Optionally checks the role. */
export function requireUser(role) {
  const id = mockSession.get();
  const user = id && db.users.find((u) => u.id === id);
  if (!user || user.status !== 'active') throw mockError('Please log in to continue.', 401);
  if (role && user.role !== role) throw mockError('You do not have permission to do this.', 403);
  return user;
}

/** A short { id, name, role } reference used in history entries. */
export const actorOf = (user) => ({ id: user.id, name: user.name, role: user.role });

/** Adds a notification for a user (shown in the bell menu). */
export function notify(userId, { type = 'info', title, message, link = null }) {
  if (!userId) return;
  db.notifications.create({ id: generateId('n'), userId, type, title, message, link, read: false });
}
