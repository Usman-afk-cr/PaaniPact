/** Display formatting helpers (English, Pakistan conventions). */

const LOCALE = 'en-GB';
const numberFormatter = new Intl.NumberFormat('en-PK');

export const formatNumber = (value, options) =>
  value === null || value === undefined || value === '' || Number.isNaN(Number(value))
    ? '—'
    : options
      ? new Intl.NumberFormat('en-PK', options).format(value)
      : numberFormatter.format(value);

/** 3600 → "Rs 3,600" */
export const formatPKR = (value) => (value === null || value === undefined || value === '' ? '—' : `Rs ${formatNumber(Math.round(value))}`);

/** Parses "YYYY-MM-DD" as a local date (avoids the UTC off-by-one-day issue). */
export function parseDate(value) {
  if (!value) return null;
  if (value instanceof Date) return value;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [y, m, d] = value.split('-').map(Number);
    return new Date(y, m - 1, d);
  }
  return new Date(value);
}

const dateFormat = (value, options) => (value ? parseDate(value).toLocaleDateString(LOCALE, options) : '—');

/** "2026-11-28" → "28 Nov 2026" */
export const formatDate = (value) => dateFormat(value, { day: 'numeric', month: 'short', year: 'numeric' });
/** "2026-11-28" → "Sat, 28 Nov" */
export const formatShortDate = (value) => dateFormat(value, { weekday: 'short', day: 'numeric', month: 'short' });
/** "2026-11-28" → "Sat" */
export const formatWeekday = (value) => (value ? parseDate(value).toLocaleDateString(LOCALE, { weekday: 'short' }) : '');
/** "2026-11-28" → 28 */
export const dayOfMonth = (value) => (value ? parseDate(value).getDate() : '');

/** "16:00" → "4:00 PM" */
export function formatTime(value) {
  if (!value) return '—';

  let h;
  let m;
  const timeOnly = String(value).match(/^(\d{1,2}):(\d{2})(?::\d{2}(?:\.\d+)?)?$/);

  if (timeOnly) {
    h = Number(timeOnly[1]);
    m = Number(timeOnly[2]);
  } else {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '—';
    h = date.getHours();
    m = date.getMinutes();
  }

  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
}

/** "06:00","08:00" → "6:00 AM – 8:00 AM" */
export const formatTimeRange = (start, end) => `${formatTime(start)} – ${formatTime(end)}`;

/** ISO timestamp → "28 Nov 2026, 4:30 PM" */
export function formatDateTime(value) {
  if (!value) return '—';
  const d = new Date(value);
  return `${formatDate(d)}, ${formatTime(`${d.getHours()}:${d.getMinutes()}`)}`;
}

/** 2.5 → "2.5 h", 150 (minutes) via formatDuration → "2h 30m" */
export const formatHours = (hours) => `${formatNumber(hours, { maximumFractionDigits: 2 })} h`;
export function formatDuration(minutes) {
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  if (!h) return `${m}m`;
  return m ? `${h}h ${m}m` : `${h}h`;
}

/** 18400 → "18.4k L" */
export const formatLiters = (value) =>
  value >= 1e6 ? `${formatNumber(value / 1e6, { maximumFractionDigits: 2 })} million L` : `${formatNumber(Math.round(value))} L`;

/** ISO timestamp → "3h ago" */
export function formatRelativeTime(value) {
  const seconds = Math.round((new Date(value).getTime() - Date.now()) / 1000);
  const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
  const abs = Math.abs(seconds);
  if (abs < 60) return rtf.format(0, 'second');
  if (abs < 3600) return rtf.format(Math.round(seconds / 60), 'minute');
  if (abs < 86400) return rtf.format(Math.round(seconds / 3600), 'hour');
  return rtf.format(Math.round(seconds / 86400), 'day');
}

export const percentChange = (current, previous) => (previous ? Math.round(((current - previous) / previous) * 1000) / 10 : 0);

/** "Muhammad Aslam" → "MA" */
export const initials = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');

/** Date `days` from today as "YYYY-MM-DD" (local time). */
export function isoDateFromToday(days = 0) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export const todayIso = () => isoDateFromToday(0);

/** "HH:mm" ↔ minutes since midnight */
export const toMinutes = (time) => {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
};
export const fromMinutes = (minutes) => `${String(Math.floor(minutes / 60) % 24).padStart(2, '0')}:${String(Math.round(minutes % 60)).padStart(2, '0')}`;
/** Hours between two "HH:mm" times. */
export const hoursBetween = (start, end) => (toMinutes(end) - toMinutes(start)) / 60;
