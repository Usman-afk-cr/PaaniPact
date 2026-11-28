import { db } from '../../mocks/store';
import { mockError, nextSequentialId, simulateRequest } from '../../mocks/mockDb';
import { actorOf, notify, requireUser } from '../../mocks/session';
import { distanceKm, litresFor } from '../../utils/geo';
import { formatDate, formatTimeRange, hoursBetween } from '../../utils/format';
import { assertContiguous, isBookable, slotIndex, withState } from './slotState';

/**
 * MOCK booking service.
 * Pending → Accepted / Rejected (owner) · Pending/Accepted → Cancelled (farmer) · Accepted → Completed (owner)
 * Accepting a booking automatically rejects other pending requests for the same slot(s).
 */

const byNewest = (a, b) => String(b.createdAt).localeCompare(String(a.createdAt));
const historyEntry = (status, user, note = '') => ({ status, at: new Date().toISOString(), by: actorOf(user), note });
const when = (b) => `${formatDate(b.date)}, ${formatTimeRange(b.startTime, b.endTime)}`;

export const createBooking = ({ tubewellId, slotIds, cropProfileId = null, areaAcres = null, message = '' }) =>
  simulateRequest(() => {
    const farmer = requireUser('farmer');
    const tubewell = db.tubewells.getById(tubewellId);
    if (!tubewell.isListed || tubewell.status !== 'Available') throw mockError('This tubewell is not accepting bookings right now.', 409);
    const index = slotIndex();
    const slots = (slotIds ?? []).map((id) => withState(db.slots.getById(id), index, farmer.id));
    const sorted = assertContiguous(slots, mockError);
    if (sorted.some((s) => !isBookable(s))) throw mockError('One of the selected slots is no longer available. Please refresh and choose again.', 409);
    if (sorted.some((s) => s.mine)) throw mockError('You already have a request for one of these slots.', 409);

    const profile = cropProfileId ? db.cropProfiles.find((p) => p.id === cropProfileId && p.farmerId === farmer.id) : null;
    const hours = sorted.reduce((sum, s) => sum + hoursBetween(s.startTime, s.endTime), 0);
    const booking = db.bookings.create({
      id: nextSequentialId(db.bookings.all(), 'BK-', 4),
      farmerId: farmer.id,
      farmerName: farmer.name,
      farmerPhone: farmer.phone,
      farmLocation: farmer.farmLocation ?? null,
      tubewellId,
      tubewellName: tubewell.name,
      ownerId: tubewell.ownerId,
      ownerName: tubewell.ownerName,
      pricePerHour: tubewell.pricePerHour,
      slotIds: sorted.map((s) => s.id),
      date: sorted[0].date,
      startTime: sorted[0].startTime,
      endTime: sorted[sorted.length - 1].endTime,
      hours,
      estimatedCost: hours * tubewell.pricePerHour,
      cropProfileId: profile?.id ?? null,
      cropLabel: profile ? profile.name : '',
      areaAcres: areaAcres ? Number(areaAcres) : profile?.fieldAreaAcres ?? null,
      message: message.trim(),
      ownerNote: '',
      distanceKm: farmer.farmLocation ? distanceKm(farmer.farmLocation, tubewell) : null,
      status: 'Pending',
      history: [historyEntry('Pending', farmer)],
    });
    notify(tubewell.ownerId, { title: 'New booking request', message: `${farmer.name} requested ${when(booking)} at ${tubewell.name}.`, link: '/owner/bookings' });
    return booking;
  });

export const getMyBookings = () =>
  simulateRequest(() => {
    const farmer = requireUser('farmer');
    return db.bookings.filter((b) => b.farmerId === farmer.id).sort(byNewest);
  });

export const getOwnerBookings = () =>
  simulateRequest(() => {
    const owner = requireUser('owner');
    const index = slotIndex();
    return db.bookings
      .filter((b) => b.ownerId === owner.id)
      .map((b) => ({
        ...b,
        // How many other pending requests compete for the same slot(s).
        conflicts: b.status === 'Pending' ? new Set(b.slotIds.flatMap((id) => (index.get(id)?.pending ?? []).map((p) => p.id)).filter((id) => id !== b.id)).size : 0,
      }))
      .sort(byNewest);
  });

export const getBooking = (id) =>
  simulateRequest(() => {
    const user = requireUser();
    const booking = db.bookings.getById(id);
    if (booking.farmerId !== user.id && booking.ownerId !== user.id) throw mockError('Booking not found.', 404);
    return booking;
  });

function ownerBooking(id) {
  const owner = requireUser('owner');
  const booking = db.bookings.getById(id);
  if (booking.ownerId !== owner.id) throw mockError('You can only manage bookings for your own tubewells.', 403);
  return { owner, booking };
}

export const acceptBooking = (id, { note = '' } = {}) =>
  simulateRequest(() => {
    const { owner, booking } = ownerBooking(id);
    if (booking.status !== 'Pending') throw mockError(`This booking is already ${booking.status.toLowerCase()}.`, 409);
    const index = slotIndex();
    const blockedSlot = booking.slotIds.map((sid) => db.slots.find((s) => s.id === sid)).find((s) => !s || !isBookable(withState(s, index)));
    if (blockedSlot !== undefined) throw mockError('This time slot is no longer free (booked, shared or blocked).', 409);

    const accepted = db.bookings.update(id, { status: 'Accepted', ownerNote: note.trim(), history: [...booking.history, historyEntry('Accepted', owner, note.trim())] });
    notify(booking.farmerId, { type: 'success', title: 'Booking accepted', message: `${booking.tubewellName} accepted your booking for ${when(booking)}.`, link: '/farmer/bookings' });

    // A confirmed slot must never be assigned to two farmers.
    const autoRejected = db.bookings.filter((b) => b.id !== id && b.status === 'Pending' && b.slotIds.some((sid) => booking.slotIds.includes(sid)));
    autoRejected.forEach((b) => {
      const reason = 'Slot was confirmed for another farmer.';
      db.bookings.update(b.id, { status: 'Rejected', ownerNote: reason, history: [...b.history, historyEntry('Rejected', owner, reason)] });
      notify(b.farmerId, { type: 'warning', title: 'Booking not possible', message: `${b.tubewellName}: ${when(b)} was confirmed for another farmer. Please choose another slot.`, link: '/farmer/bookings' });
    });
    return { booking: accepted, autoRejected: autoRejected.map((b) => b.id) };
  });

export const rejectBooking = (id, { note = '' } = {}) =>
  simulateRequest(() => {
    const { owner, booking } = ownerBooking(id);
    if (booking.status !== 'Pending') throw mockError(`This booking is already ${booking.status.toLowerCase()}.`, 409);
    const updated = db.bookings.update(id, { status: 'Rejected', ownerNote: note.trim(), history: [...booking.history, historyEntry('Rejected', owner, note.trim())] });
    notify(booking.farmerId, { type: 'error', title: 'Booking rejected', message: `${booking.tubewellName} rejected your request for ${when(booking)}.${note ? ` Note: ${note}` : ''}`, link: '/farmer/bookings' });
    return updated;
  });

export const cancelBooking = (id, { note = '' } = {}) =>
  simulateRequest(() => {
    const farmer = requireUser('farmer');
    const booking = db.bookings.getById(id);
    if (booking.farmerId !== farmer.id) throw mockError('You can only cancel your own bookings.', 403);
    if (!['Pending', 'Accepted'].includes(booking.status)) throw mockError(`A ${booking.status.toLowerCase()} booking cannot be cancelled.`, 409);
    const updated = db.bookings.update(id, { status: 'Cancelled', history: [...booking.history, historyEntry('Cancelled', farmer, note.trim())] });
    notify(booking.ownerId, { type: 'warning', title: 'Booking cancelled', message: `${farmer.name} cancelled ${when(booking)} at ${booking.tubewellName}. The slot is free again.`, link: '/owner/bookings' });
    return updated;
  });

/** Owner marks an accepted booking as completed and records the hours actually used. */
export const completeBooking = (id, { hoursUsed, note = '' }) =>
  simulateRequest(() => {
    const { owner, booking } = ownerBooking(id);
    if (booking.status !== 'Accepted') throw mockError('Only accepted bookings can be completed.', 409);
    const hours = Number(hoursUsed);
    if (!(hours > 0)) throw mockError('Enter the hours used.');
    const tubewell = db.tubewells.find((t) => t.id === booking.tubewellId);
    const updated = db.bookings.update(id, { status: 'Completed', hoursUsed: hours, history: [...booking.history, historyEntry('Completed', owner, note.trim())] });
    db.usage.create({
      id: nextSequentialId(db.usage.all(), 'WU-', 3),
      source: 'booking',
      refId: booking.id,
      tubewellId: booking.tubewellId,
      tubewellName: booking.tubewellName,
      ownerId: booking.ownerId,
      farmerId: booking.farmerId,
      farmerName: booking.farmerName,
      date: booking.date,
      hours,
      litres: litresFor(hours, tubewell?.flowRateCusec ?? 1),
      confirmed: true,
      recordedBy: actorOf(owner),
      note: note.trim(),
    });
    notify(booking.farmerId, { title: 'Water usage recorded', message: `${booking.tubewellName} recorded ${hours} h for booking ${booking.id}.`, link: '/farmer/usage' });
    return updated;
  });
