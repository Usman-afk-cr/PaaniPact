import { db } from '../../mocks/store';
import { mockError, nextSequentialId, simulateRequest } from '../../mocks/mockDb';
import { actorOf, notify, requireUser } from '../../mocks/session';
import { litresFor } from '../../utils/geo';

/**
 * MOCK water-usage service.
 * Owners record usage (confirmed). Farmers can self-report usage for their own completed
 * bookings (unconfirmed until the owner confirms it).
 */

const byDate = (a, b) => String(b.date).localeCompare(String(a.date)) || String(b.createdAt).localeCompare(String(a.createdAt));

export const getUsage = () =>
  simulateRequest(() => {
    const user = requireUser();
    const list = user.role === 'owner' ? db.usage.filter((u) => u.ownerId === user.id) : db.usage.filter((u) => u.farmerId === user.id);
    return list.sort(byDate);
  });

/**
 * Record usage against a booking. Owner → confirmed; farmer → self-reported (unconfirmed).
 * `bookingId` must be an Accepted or Completed booking.
 */
export const recordUsage = ({ bookingId, hours, date = null, note = '' }) =>
  simulateRequest(() => {
    const user = requireUser();
    const booking = db.bookings.getById(bookingId);
    const isOwner = user.role === 'owner' && booking.ownerId === user.id;
    const isFarmer = user.role === 'farmer' && booking.farmerId === user.id;
    if (!isOwner && !isFarmer) throw mockError('You can only record usage for your own bookings.', 403);
    if (!['Accepted', 'Completed'].includes(booking.status)) throw mockError('Usage can only be recorded for accepted or completed bookings.', 409);
    if (!(Number(hours) > 0)) throw mockError('Enter the hours used.');
    const tubewell = db.tubewells.find((t) => t.id === booking.tubewellId);
    const record = db.usage.create({
      id: nextSequentialId(db.usage.all(), 'WU-', 3),
      source: 'booking',
      refId: booking.id,
      tubewellId: booking.tubewellId,
      tubewellName: booking.tubewellName,
      ownerId: booking.ownerId,
      farmerId: booking.farmerId,
      farmerName: booking.farmerName,
      date: date || booking.date,
      hours: Number(hours),
      litres: litresFor(Number(hours), tubewell?.flowRateCusec ?? 1),
      confirmed: isOwner,
      recordedBy: actorOf(user),
      note: note.trim(),
    });
    notify(isOwner ? booking.farmerId : booking.ownerId, {
      title: isOwner ? 'Water usage recorded' : 'Usage reported by farmer',
      message: `${hours} h for booking ${booking.id} at ${booking.tubewellName}${isOwner ? '' : ' – please confirm'}.`,
      link: isOwner ? '/farmer/usage' : '/owner/usage',
    });
    return record;
  });

export const confirmUsage = (id) =>
  simulateRequest(() => {
    const owner = requireUser('owner');
    const record = db.usage.getById(id);
    if (record.ownerId !== owner.id) throw mockError('You can only confirm usage at your own tubewells.', 403);
    return db.usage.update(id, { confirmed: true, confirmedBy: actorOf(owner) });
  });

export const deleteUsage = (id) =>
  simulateRequest(() => {
    const user = requireUser();
    const record = db.usage.getById(id);
    const allowed = record.ownerId === user.id || (record.recordedBy?.id === user.id && !record.confirmed);
    if (!allowed) throw mockError('You cannot delete this record.', 403);
    db.usage.remove(id);
    return true;
  });
