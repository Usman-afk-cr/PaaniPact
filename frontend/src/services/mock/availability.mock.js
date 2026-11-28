import { db } from '../../mocks/store';
import { slotId } from '../../mocks/availability';
import { mockError, simulateRequest } from '../../mocks/mockDb';
import { mockSession, requireUser } from '../../mocks/session';
import { fromMinutes, toMinutes, todayIso } from '../../utils/format';
import { slotIndex, withState } from './slotState';

/** MOCK availability service – owners publish/block time slots; farmers see live slot state. */

const sortSlots = (a, b) => (a.date + a.startTime).localeCompare(b.date + b.startTime);

export const getSlots = (tubewellId, { from = todayIso(), to = null } = {}) =>
  simulateRequest(() => {
    const index = slotIndex();
    const viewer = mockSession.get();
    return db.slots
      .filter((s) => s.tubewellId === tubewellId && s.date >= from && (!to || s.date <= to))
      .map((s) => withState(s, index, viewer))
      .sort(sortSlots);
  });

function ownWell(tubewellId) {
  const owner = requireUser('owner');
  const tubewell = db.tubewells.getById(tubewellId);
  if (tubewell.ownerId !== owner.id) throw mockError('You can only manage your own tubewells.', 403);
  return tubewell;
}

/** Creates slots of `slotHours` between startTime and endTime on each date (skips duplicates). */
export const addSlots = ({ tubewellId, dates, startTime, endTime, slotHours = 2 }) =>
  simulateRequest(() => {
    const tubewell = ownWell(tubewellId);
    const start = toMinutes(startTime);
    const end = toMinutes(endTime);
    if (end <= start) throw mockError('End time must be after start time.');
    if (end - start < slotHours * 60) throw mockError('The time window is shorter than one slot.');
    if (!dates?.length) throw mockError('Select at least one date.');
    const existing = new Set(db.slots.filter((s) => s.tubewellId === tubewellId).map((s) => s.id));
    const created = [];
    let skipped = 0;
    dates.forEach((date) => {
      for (let m = start; m + slotHours * 60 <= end; m += slotHours * 60) {
        const s = fromMinutes(m);
        const id = slotId(tubewellId, date, s);
        const overlaps = db.slots.all().some((x) => x.tubewellId === tubewellId && x.date === date && toMinutes(x.startTime) < m + slotHours * 60 && toMinutes(x.endTime) > m);
        if (existing.has(id) || overlaps) {
          skipped += 1;
          continue;
        }
        created.push({ id, tubewellId, ownerId: tubewell.ownerId, date, startTime: s, endTime: fromMinutes(m + slotHours * 60), status: 'open' });
      }
    });
    if (created.length) db.slots.createMany(created);
    return { created: created.length, skipped };
  });

export const setSlotStatus = (id, status) =>
  simulateRequest(() => {
    const slot = db.slots.getById(id);
    ownWell(slot.tubewellId);
    const live = withState(slot, slotIndex());
    if (status === 'blocked' && (live.state === 'booked' || live.state === 'shared')) throw mockError('This slot is already booked or reserved for sharing.', 409);
    if (status === 'blocked' && live.pendingCount) throw mockError('Reject the pending requests for this slot before blocking it.', 409);
    return db.slots.update(id, { status });
  });

export const deleteSlot = (id) =>
  simulateRequest(() => {
    const slot = db.slots.getById(id);
    ownWell(slot.tubewellId);
    const live = withState(slot, slotIndex());
    if (live.state !== 'open' && live.state !== 'blocked') throw mockError('Only free slots can be deleted.', 409);
    db.slots.remove(id);
    return true;
  });
