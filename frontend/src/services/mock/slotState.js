import { db } from '../../mocks/store';

/**
 * Derives the live state of availability slots from bookings and sharing sessions.
 *
 *   blocked   – the owner closed it
 *   booked    – an Accepted/Completed booking holds it
 *   shared    – a sharing session (not declined/cancelled) reserves it
 *   requested – open, but one or more Pending booking requests exist
 *   open      – free
 */
const ACTIVE_SESSION = ['Pending approval', 'Open', 'Allocated', 'Completed'];

export function slotIndex() {
  const holders = new Map(); // slotId → { booking?, session?, pending: [] }
  const entry = (id) => {
    if (!holders.has(id)) holders.set(id, { booking: null, session: null, pending: [] });
    return holders.get(id);
  };
  db.bookings.all().forEach((b) => {
    if (b.status === 'Accepted' || b.status === 'Completed') b.slotIds.forEach((id) => (entry(id).booking = b));
    else if (b.status === 'Pending') b.slotIds.forEach((id) => entry(id).pending.push(b));
  });
  db.sessions.all().forEach((s) => {
    if (ACTIVE_SESSION.includes(s.status)) s.slotIds.forEach((id) => (entry(id).session = s));
  });
  return holders;
}

export function withState(slot, index, viewerId) {
  const h = index.get(slot.id) ?? { booking: null, session: null, pending: [] };
  let state = slot.status;
  if (slot.status !== 'blocked') {
    if (h.booking) state = 'booked';
    else if (h.session) state = 'shared';
    else if (h.pending.length) state = 'requested';
  }
  return {
    ...slot,
    state,
    pendingCount: h.pending.length,
    bookingId: h.booking?.id ?? null,
    bookedBy: h.booking ? h.booking.farmerName : null,
    sessionId: h.session?.id ?? null,
    mine: Boolean(viewerId && (h.booking?.farmerId === viewerId || h.pending.some((b) => b.farmerId === viewerId))),
  };
}

/** True when the slot can still be requested by a farmer. */
export const isBookable = (slot) => slot.state === 'open' || slot.state === 'requested';

/** Slots are bookable together only when they are on one day and back-to-back. */
export function assertContiguous(slots, mockError) {
  if (!slots.length) throw mockError('Select at least one time slot.');
  const sorted = [...slots].sort((a, b) => a.startTime.localeCompare(b.startTime));
  if (sorted.some((s) => s.date !== sorted[0].date || s.tubewellId !== sorted[0].tubewellId)) throw mockError('Selected slots must be on the same day at the same tubewell.');
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i].startTime !== sorted[i - 1].endTime) throw mockError('Selected slots must be back-to-back.');
  }
  return sorted;
}
