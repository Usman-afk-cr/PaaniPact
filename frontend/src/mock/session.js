import { activityDb, notificationsDb, usersDb } from './collections';
import { mockError } from './mockDb';

/**
 * Mock session + helpers shared by the mock services.
 *
 * The logged-in user id is kept in sessionStorage (per browser TAB), so you can be logged in
 * as a farmer in one tab and as an owner in another – perfect for demos. With "remember me"
 * it is also kept in localStorage so a new tab starts logged in.
 *
 * With a real backend, the server knows the user from the auth token instead.
 */

const SESSION_KEY = 'paanipact-session';

export const session = {
  get() {
    try {
      return sessionStorage.getItem(SESSION_KEY) || localStorage.getItem(SESSION_KEY);
    } catch {
      return null;
    }
  },
  set(userId, remember) {
    sessionStorage.setItem(SESSION_KEY, userId);
    if (remember) localStorage.setItem(SESSION_KEY, userId);
  },
  clear() {
    const id = sessionStorage.getItem(SESSION_KEY);
    sessionStorage.removeItem(SESSION_KEY);
    if (!id || localStorage.getItem(SESSION_KEY) === id) localStorage.removeItem(SESSION_KEY);
  },
};

/** Removes the mock password before a user object leaves the "server". */
export const publicUser = (user) => {
  if (!user) return null;
  // eslint-disable-next-line no-unused-vars
  const { password, ...rest } = user;
  return rest;
};

export function currentUser() {
  const id = session.get();
  const user = id ? usersDb.find((u) => u.id === id) : null;
  return user && user.status === 'active' ? user : null;
}

/** Throws (like a 401/403 from a server) unless someone with one of `roles` is logged in. */
export function requireUser(roles) {
  const user = currentUser();
  if (!user) throw mockError('errors.notLoggedIn', 401);
  if (roles && !roles.includes(user.role)) throw mockError('errors.forbidden', 403);
  return user;
}

export const actorOf = (user) => ({ id: user.id, name: user.name, role: user.role });

/**
 * Records an action in the activity log. When an admin acts for someone, pass `onBehalfOf`
 * – the admin remains the visible actor.
 */
export function logActivity({ actor, action, target, onBehalfOf = null, details = null }) {
  return activityDb.create({ at: new Date().toISOString(), actor, action, target, onBehalfOf, details }, 'act');
}

/** Creates a notification for a user (texts are translation keys + values). */
export function notify(userId, { type = 'info', titleKey, messageKey, values = {}, link = null }) {
  if (!userId) return null;
  return notificationsDb.create({ userId, type, titleKey, messageKey, values, link, read: false }, 'n');
}

/** "0301-1111222" → "0301-•••••22" (contact details are hidden until a request is accepted). */
export const maskPhone = (phone = '') => (phone.length > 6 ? `${phone.slice(0, 5)}•••••${phone.slice(-2)}` : '•••••');
