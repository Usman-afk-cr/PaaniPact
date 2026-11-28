/** Geographic helpers for maps and distances. */

const EARTH_RADIUS_KM = 6371;
const toRad = (deg) => (deg * Math.PI) / 180;

/** Straight-line distance between two { lat, lng } points, in km. */
export function distanceKm(a, b) {
  if (!a || !b || !Number.isFinite(a.lat) || !Number.isFinite(b.lat)) return null;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h));
}

/** 0.42 → "420 m", 3.456 → "3.5 km" */
export function formatDistance(km) {
  if (km === null || km === undefined || Number.isNaN(km)) return '—';
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km.toFixed(km < 10 ? 1 : 0)} km`;
}

/** 1 cusec ≈ 28.3 litres/second ≈ 101,940 litres/hour. */
export const LITRES_PER_CUSEC_HOUR = 101940;
export const litresFor = (hours, cusec = 1) => Math.round(hours * cusec * LITRES_PER_CUSEC_HOUR);
