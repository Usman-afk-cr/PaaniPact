import { apiClient } from './apiClient';
import { emitDataChange } from './dataEvents';
import { env } from '../config/env';
import { mockError, nextSequentialId, simulateRequest } from '../mock/mockDb';
import { tubeWellsDb, usersDb } from '../mock/collections';
import { actorOf, currentUser, logActivity, notify, requireUser } from '../mock/session';
import { normalizePhone } from '../utils/validators';

/**
 * Tube well service – registration and management of tube wells.
 *
 * Who can do what (enforced here in mock mode, by the server later):
 *   farmer → read active tube wells (map)
 *   owner  → register / edit / change availability of THEIR OWN tube wells, confirm ownership
 *   admin  → everything, including registering on behalf of owners, (de)activating, assigning owners.
 *            Admin actions on someone else's well are logged with "on behalf of".
 *
 * Expected backend endpoints:
 *   GET    /tube-wells?active=true          → TubeWell[]   (map, farmers)
 *   GET    /tube-wells/mine                 → TubeWell[]   (owner)
 *   GET    /tube-wells                      → TubeWell[]   (admin, all incl. inactive)
 *   GET    /tube-wells/:id                  → TubeWell
 *   POST   /tube-wells                      → TubeWell
 *   PATCH  /tube-wells/:id                  → TubeWell     (details)
 *   PATCH  /tube-wells/:id/availability     → TubeWell
 *   PATCH  /tube-wells/:id/active           { isActive }   → TubeWell   (admin)
 *   PATCH  /tube-wells/:id/owner            { ownerId }    → TubeWell   (admin)
 *   POST   /tube-wells/:id/verify                          → TubeWell   (owner confirms)
 */

const DETAIL_FIELDS = [
  'name', 'ownerName', 'ownerPhone', 'lat', 'lng', 'address', 'district', 'waterAvailability', 'operationalStatus',
  'availability', 'operatingHours', 'flowRateCusec', 'pricePerHour', 'powerSource', 'depthFt', 'notes',
];
const AVAILABILITY_FIELDS = ['availability', 'operationalStatus', 'waterAvailability', 'operatingHours', 'pricePerHour'];

const pick = (obj, keys) => Object.fromEntries(keys.filter((k) => obj[k] !== undefined).map((k) => [k, obj[k]]));
const target = (tw) => ({ type: 'tubewell', id: tw.id, name: tw.id });

/** Owner's name for "on behalf of" when an admin acts on a well that isn't theirs. */
const behalfOf = (user, tw) => (user.role === 'admin' && (tw.ownerId || tw.ownerName) ? { id: tw.ownerId, name: tw.ownerName } : null);

function editableWell(id) {
  const user = requireUser(['owner', 'admin']);
  const tw = tubeWellsDb.getById(id);
  if (user.role === 'owner' && tw.ownerId !== user.id) throw mockError('errors.forbidden', 403);
  return { user, tw };
}

/**
 * Converts numeric form fields to numbers. Only touches fields that were actually sent –
 * a partial update (e.g. availability only) must never blank out coordinates or capacity.
 */
function cleanNumbers(data) {
  const out = { ...data };
  ['lat', 'lng', 'flowRateCusec', 'pricePerHour', 'depthFt'].forEach((key) => {
    if (!(key in out)) return;
    if (out[key] === '' || out[key] === null) out[key] = key === 'lat' || key === 'lng' ? undefined : null;
    else out[key] = Number(out[key]);
    if (out[key] === undefined) delete out[key];
  });
  return out;
}

const mockService = {
  /** Active tube wells for the farmer map. */
  listActive: () => simulateRequest(() => tubeWellsDb.filter((tw) => tw.isActive)),

  listMine: () =>
    simulateRequest(() => {
      const user = requireUser(['owner']);
      return tubeWellsDb.filter((tw) => tw.ownerId === user.id);
    }),

  listAll: () =>
    simulateRequest(() => {
      requireUser(['admin']);
      return tubeWellsDb.all();
    }),

  get: (id) =>
    simulateRequest(() => {
      const tw = tubeWellsDb.getById(id);
      const user = currentUser();
      if (!tw.isActive && user?.role !== 'admin' && tw.ownerId !== user?.id) throw mockError('errors.notFound', 404);
      return tw;
    }),

  /**
   * Register a tube well.
   * Owner: always for themselves. Admin: `ownerMode` = 'existing' (ownerId) or 'unregistered'
   * (ownerName + ownerPhone, ownership pending verification).
   */
  create: (data) =>
    simulateRequest(() => {
      const user = requireUser(['owner', 'admin']);
      const base = cleanNumbers(pick(data, DETAIL_FIELDS));
      let owner = { ownerId: user.id, ownerName: user.name, ownerPhone: base.ownerPhone || user.phone, ownershipStatus: 'verified' };

      if (user.role === 'admin') {
        if (data.ownerMode === 'existing') {
          const existing = usersDb.find((u) => u.id === data.ownerId && u.role === 'owner');
          if (!existing) throw mockError('errors.ownerRequired', 400);
          owner = { ownerId: existing.id, ownerName: existing.name, ownerPhone: base.ownerPhone || existing.phone, ownershipStatus: 'pending_verification' };
        } else {
          // Avoid duplicate owners: if someone already registered with this phone, link to them.
          const phone = normalizePhone(data.ownerPhone);
          const existing = usersDb.find((u) => u.role === 'owner' && u.phone === phone);
          owner = existing
            ? { ownerId: existing.id, ownerName: existing.name, ownerPhone: phone, ownershipStatus: 'pending_verification' }
            : { ownerId: null, ownerName: data.ownerName.trim(), ownerPhone: phone, ownershipStatus: 'pending_verification' };
        }
      }

      const tw = tubeWellsDb.create({
        ...base,
        ...owner,
        id: nextSequentialId(tubeWellsDb.all(), 'TW-'),
        availability: base.availability || 'Available',
        operationalStatus: base.operationalStatus || 'Operational',
        isActive: true,
        registeredBy: actorOf(user),
        registeredAt: new Date().toISOString(),
      });

      logActivity({ actor: actorOf(user), action: 'tubewell_registered', target: target(tw), onBehalfOf: behalfOf(user, tw) });
      if (user.role === 'admin') {
        notify(tw.ownerId, {
          type: 'warning',
          titleKey: 'notifications.verifyWellTitle',
          messageKey: 'notifications.verifyWellMessage',
          values: { tubeWell: tw.name, admin: user.name },
          link: '/owner/tube-wells',
        });
      }
      return tw;
    }),

  update: (id, changes) =>
    simulateRequest(() => {
      const { user, tw } = editableWell(id);
      const updated = tubeWellsDb.update(id, cleanNumbers(pick(changes, DETAIL_FIELDS)));
      logActivity({ actor: actorOf(user), action: 'tubewell_updated', target: target(tw), onBehalfOf: behalfOf(user, tw) });
      return updated;
    }),

  updateAvailability: (id, changes) =>
    simulateRequest(() => {
      const { user, tw } = editableWell(id);
      const availabilityChanges = cleanNumbers(pick(changes, AVAILABILITY_FIELDS));
      if (changes.availability === 'Available' || changes.availability === 'Unavailable') {
        availabilityChanges.isActive = changes.availability === 'Available';
      }
      const updated = tubeWellsDb.update(id, availabilityChanges);
      logActivity({ actor: actorOf(user), action: 'tubewell_availability', target: target(tw), onBehalfOf: behalfOf(user, tw) });
      return updated;
    }),

  setActive: (id, isActive) =>
    simulateRequest(() => {
      const user = requireUser(['admin']);
      const tw = tubeWellsDb.getById(id);
      const updated = tubeWellsDb.update(id, { isActive });
      logActivity({ actor: actorOf(user), action: isActive ? 'tubewell_activated' : 'tubewell_deactivated', target: target(tw), onBehalfOf: behalfOf(user, tw) });
      return updated;
    }),

  assignOwner: (id, ownerId) =>
    simulateRequest(() => {
      const user = requireUser(['admin']);
      const owner = usersDb.find((u) => u.id === ownerId && u.role === 'owner');
      if (!owner) throw mockError('errors.ownerRequired', 400);
      const tw = tubeWellsDb.getById(id);
      const updated = tubeWellsDb.update(id, { ownerId: owner.id, ownerName: owner.name, ownerPhone: owner.phone, ownershipStatus: 'pending_verification' });
      logActivity({ actor: actorOf(user), action: 'tubewell_assigned', target: target(tw), onBehalfOf: { id: owner.id, name: owner.name } });
      notify(owner.id, {
        type: 'warning',
        titleKey: 'notifications.verifyWellTitle',
        messageKey: 'notifications.verifyWellMessage',
        values: { tubeWell: tw.name, admin: user.name },
        link: '/owner/tube-wells',
      });
      return updated;
    }),

  /** Owner confirms a tube well that an admin registered or assigned to them. */
  verifyOwnership: (id) =>
    simulateRequest(() => {
      const user = requireUser(['owner']);
      const tw = tubeWellsDb.getById(id);
      if (tw.ownerId !== user.id) throw mockError('errors.forbidden', 403);
      const updated = tubeWellsDb.update(id, { ownershipStatus: 'verified', verifiedAt: new Date().toISOString() });
      logActivity({ actor: actorOf(user), action: 'tubewell_verified', target: target(tw) });
      return updated;
    }),
};

const changed = async (request) => {
  const result = await request;
  emitDataChange('tube-wells', 'activity');
  return result;
};

const apiService = {
  listActive: () => apiClient.get('/tube-wells', { params: { active: true } }),
  listMine: async () => {
    const response = await apiClient.get('/tubewells/my');
    return (response?.tubewells ?? []).map((w) => {
      const active = Boolean(w.IsActive ?? w.is_active ?? true);
      return {
        ...w,
        id: String(w.TubewellID ?? w.tubewell_id),
        name: w.Title ?? w.title ?? 'Tubewell',
        address: w.Address ?? w.address ?? '',
        lat: Number(w.Latitude ?? w.latitude ?? 0),
        lng: Number(w.Longitude ?? w.longitude ?? 0),
        pricePerHour: Number(w.HourlyRate ?? w.hourly_rate ?? 0),
        isActive: active,
        isListed: active,
        availability: active ? 'Available' : 'Unavailable',
        status: active ? 'Available' : 'Unavailable',
        operationalStatus: 'Operational',
      };
    });
  },
  listAll: () => apiClient.get('/tube-wells'),
  get: (id) => apiClient.get(`/tube-wells/${id}`),
  create: (data) => changed(apiClient.post('/tube-wells', data)),
  update: (id, changes) => changed(apiClient.patch(`/tube-wells/${id}`, changes)),
  updateAvailability: (id, changes) =>
    changed(apiClient.patch(`/tubewells/${id}/availability`, {
      availability: changes.availability,
    })),
  setActive: (id, isActive) => changed(apiClient.patch(`/tube-wells/${id}/active`, { isActive })),
  assignOwner: (id, ownerId) => changed(apiClient.patch(`/tube-wells/${id}/owner`, { ownerId })),
  verifyOwnership: (id) => changed(apiClient.post(`/tube-wells/${id}/verify`)),
};

export const tubeWellService = env.useMock ? mockService : apiService;

/** Can a farmer request water from this tube well right now? */
export const isRequestable = (tw) => tw.isActive && tw.availability === 'Available' && tw.operationalStatus === 'Operational';
