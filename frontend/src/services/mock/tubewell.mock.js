import { db } from '../../mocks/store';
import { mockError, nextSequentialId, simulateRequest } from '../../mocks/mockDb';
import { requireUser } from '../../mocks/session';
import { distanceKm } from '../../utils/geo';
import { todayIso } from '../../utils/format';
import { isBookable, slotIndex, withState } from './slotState';

/** MOCK tubewell service – owners register/update wells; farmers discover them. */

const NUMERIC = ['pricePerHour', 'flowRateCusec', 'depthFt', 'lat', 'lng'];

function clean(data) {
  const out = { ...data };
  NUMERIC.forEach((key) => {
    if (key in out) out[key] = out[key] === '' || out[key] === null ? null : Number(out[key]);
  });
  return out;
}

/** Adds distance and upcoming-slot summary for farmer views. */
function enrich(tubewell, origin, index) {
  const today = todayIso();
  const upcoming = db.slots
    .filter((s) => s.tubewellId === tubewell.id && s.date >= today)
    .map((s) => withState(s, index))
    .filter(isBookable)
    .sort((a, b) => (a.date + a.startTime).localeCompare(b.date + b.startTime));
  return {
    ...tubewell,
    distanceKm: origin ? distanceKm(origin, tubewell) : null,
    openSlotCount: upcoming.length,
    nextOpenSlot: upcoming[0] ?? null,
  };
}

export const getNearbyTubewells = ({ lat, lng, radiusKm, search = '', status = '', powerSource = '', maxPrice = null, sort = 'distance' } = {}) =>
  simulateRequest(() => {
    const origin = lat != null && lng != null ? { lat, lng } : null;
    const index = slotIndex();
    const q = search.trim().toLowerCase();
    let list = db.tubewells
      .filter((t) => t.isListed)
      .map((t) => enrich(t, origin, index))
      .filter((t) => !radiusKm || !origin || t.distanceKm == null || t.distanceKm <= radiusKm)
      .filter((t) => !status || t.status === status)
      .filter((t) => !powerSource || t.powerSource === powerSource)
      .filter((t) => maxPrice == null || t.pricePerHour <= maxPrice)
      .filter((t) => !q || [t.name, t.address, t.ownerName, t.district].some((v) => v?.toLowerCase().includes(q)));
    const sorters = {
      distance: (a, b) => (a.distanceKm ?? 1e9) - (b.distanceKm ?? 1e9),
      price: (a, b) => a.pricePerHour - b.pricePerHour,
      rating: (a, b) => (b.rating ?? 0) - (a.rating ?? 0),
      flow: (a, b) => b.flowRateCusec - a.flowRateCusec,
    };
    list = list.sort(sorters[sort] ?? sorters.distance);
    return list;
  });

export const getTubewell = (id, origin = null) =>
  simulateRequest(() => {
    const tubewell = db.tubewells.getById(id);
    return enrich(tubewell, origin, slotIndex());
  });

export const getMyTubewells = () =>
  simulateRequest(() => {
    const owner = requireUser('owner');
    const index = slotIndex();
    return db.tubewells
      .filter((t) => t.ownerId === owner.id)
      .map((t) => ({
        ...enrich(t, null, index),
        pendingRequests: db.bookings.filter((b) => b.tubewellId === t.id && b.status === 'Pending').length,
        acceptedBookings: db.bookings.filter((b) => b.tubewellId === t.id && b.status === 'Accepted').length,
      }));
  });

export const createTubewell = (data) =>
  simulateRequest(() => {
    const owner = requireUser('owner');
    if (data.lat == null || data.lng == null) throw mockError('Select the tubewell location on the map.');
    const id = nextSequentialId(db.tubewells.all(), 'TW-', 3);
    return db.tubewells.create({
      rating: null,
      notes: '',
      isListed: true,
      ...clean(data),
      id,
      ownerId: owner.id,
      ownerName: owner.name,
      ownerPhone: owner.phone,
    });
  });

export const updateTubewell = (id, changes) =>
  simulateRequest(() => {
    const owner = requireUser('owner');
    const tubewell = db.tubewells.getById(id);
    if (tubewell.ownerId !== owner.id) throw mockError('You can only edit your own tubewells.', 403);
    const { ownerId: _o, id: _i, ...rest } = clean(changes);
    return db.tubewells.update(id, rest);
  });

export const deleteTubewell = (id) =>
  simulateRequest(() => {
    const owner = requireUser('owner');
    const tubewell = db.tubewells.getById(id);
    if (tubewell.ownerId !== owner.id) throw mockError('You can only delete your own tubewells.', 403);
    const active = db.bookings.filter((b) => b.tubewellId === id && (b.status === 'Pending' || b.status === 'Accepted'));
    if (active.length) throw mockError(`This tubewell has ${active.length} open booking(s). Resolve them before deleting.`, 409);
    db.tubewells.remove(id);
    db.slots.filter((s) => s.tubewellId === id).forEach((s) => db.slots.remove(s.id));
    return true;
  });
