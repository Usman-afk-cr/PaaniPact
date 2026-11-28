/**
 * Publish/subscribe channel: "data in collection X changed".
 *
 * Services announce changes here; screens using useAsync(…, { refreshOn: ['bookings'] })
 * reload themselves. In mock mode, changes from other browser tabs are announced too.
 * With the FastAPI backend this could later be driven by polling or WebSockets.
 */
const listeners = new Set();

export function emitDataChange(...collections) {
  listeners.forEach((listener) => {
    if (listener.collections.some((c) => collections.includes(c))) listener.callback(collections);
  });
}

export function subscribeToData(collections, callback) {
  const listener = { collections, callback };
  listeners.add(listener);
  return () => listeners.delete(listener);
}
