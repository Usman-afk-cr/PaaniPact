import { daysFromToday } from './seedUtils';
import { tubewellsSeed } from './tubewells';

/**
 * MOCK DATA – availability slots published by owners.
 *
 * Stored status is only "open" or "blocked". Whether a slot is booked, requested or reserved
 * for a sharing session is DERIVED from bookings and sessions (see services/mock/availability.mock.js),
 * so a confirmed slot can never be double-assigned.
 *
 * Slot id format: SL-<well>-<yyyymmdd>-<hhmm>  e.g. SL-001-20261129-0600
 */

export const slotId = (tubewellId, date, start) => `SL-${tubewellId.replace('TW-', '')}-${date.replaceAll('-', '')}-${start.replace(':', '')}`;

const hhmm = (h) => `${String(h).padStart(2, '0')}:00`;

/** Two-hour windows inside the operating hours (lunch hour 12–14 skipped for electric wells). */
function windowsFor(tw) {
  const open = Number(tw.operatingHours.open.slice(0, 2));
  const close = Number(tw.operatingHours.close.slice(0, 2));
  const out = [];
  for (let h = open; h + 2 <= close; h += 2) out.push([hhmm(h), hhmm(h + 2)]);
  return out;
}

const BLOCKED = new Set(['TW-001|5|10:00', 'TW-003|2|14:00']);

export function availabilitySeed() {
  const slots = [];
  tubewellsSeed
    .filter((tw) => tw.status === 'Available')
    .forEach((tw) => {
      for (let day = -10; day <= 6; day++) {
        const date = daysFromToday(day);
        windowsFor(tw).forEach(([startTime, endTime]) => {
          slots.push({
            id: slotId(tw.id, date, startTime),
            tubewellId: tw.id,
            ownerId: tw.ownerId,
            date,
            startTime,
            endTime,
            status: BLOCKED.has(`${tw.id}|${day}|${startTime}`) ? 'blocked' : 'open',
          });
        });
      }
    });
  return slots;
}
