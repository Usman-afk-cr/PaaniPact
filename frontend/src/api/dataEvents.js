/**
 * Tiny publish/subscribe channel: "data in collection X changed".
 *
 * Why: a farmer's request, an owner's reply and an admin's change must show up everywhere
 * immediately. Services announce changes here; screens that show that data (via
 * useAsync's `refreshOn` option) reload themselves.
 *
 * In mock mode, changes made in OTHER browser tabs are announced too (see mockDb.js), so a
 * farmer tab and an owner tab update live side by side. With a real backend this could later
 * be driven by WebSockets or polling – screens wouldn't need to change.
 */

const listeners = new Set();

/** Announce that one or more collections changed, e.g. emitDataChange('requests'). */
export function emitDataChange(...collections) {
  listeners.forEach((listener) => {
    if (listener.collections.some((c) => collections.includes(c))) listener.callback(collections);
  });
}

/** Listen for changes to the given collections. Returns an unsubscribe function. */
export function subscribeToData(collections, callback) {
  const listener = { collections, callback };
  listeners.add(listener);
  return () => listeners.delete(listener);
}
