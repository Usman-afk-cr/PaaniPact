/** Helpers for seed data so sample dates always look current. */

export const MOCK_CENTER = { lat: 31.4187, lng: 73.0791 }; // Faisalabad

export function toIsoDate(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function daysFromToday(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return toIsoDate(date);
}

export const hoursAgo = (hours) => new Date(Date.now() - hours * 3600 * 1000).toISOString();

/** Timestamp at a given day offset and HH:mm. */
export function at(days, time = '09:00') {
  const [h, m] = time.split(':').map(Number);
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(h, m, 0, 0);
  return d.toISOString();
}

export const offset = (dLat, dLng) => ({ lat: +(MOCK_CENTER.lat + dLat).toFixed(5), lng: +(MOCK_CENTER.lng + dLng).toFixed(5) });

/** Deterministic pseudo-random numbers (mulberry32). */
export function seededRandom(seed) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}
