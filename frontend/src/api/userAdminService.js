import { apiClient } from './apiClient';
import { emitDataChange } from './dataEvents';
import { env } from '../config/env';
import { mockError, simulateRequest } from '../mock/mockDb';
import { requestsDb, tubeWellsDb, usersDb } from '../mock/collections';
import { actorOf, logActivity, publicUser, requireUser } from '../mock/session';
import { normalizePhone } from '../utils/validators';

/**
 * Shared admin logic for managing user accounts of one role.
 * farmerService and ownerService (below) are thin wrappers with role-specific extras.
 *
 * Expected backend endpoints (role = farmers | owners):
 *   GET   /admin/{role}              → User[] (with counts)
 *   GET   /admin/{role}/:id          → User
 *   PUT   /admin/{role}/:id          → User
 *   PATCH /admin/{role}/:id/status   { status: 'active'|'inactive' } → User
 */

const EDITABLE = ['name', 'phone', 'email', 'district', 'tehsil', 'village', 'farmLocation', 'farmSizeAcres', 'primaryCrops'];

function withCounts(user) {
  const requests = requestsDb.filter((r) => r.farmerId === user.id || r.ownerId === user.id);
  return {
    ...publicUser(user),
    requestCount: requests.length,
    tubeWellCount: user.role === 'owner' ? tubeWellsDb.filter((tw) => tw.ownerId === user.id).length : undefined,
  };
}

function makeMock(role) {
  const getUser = (id) => {
    const user = usersDb.getById(id);
    if (user.role !== role) throw mockError('errors.notFound', 404);
    return user;
  };
  return {
    list: () =>
      simulateRequest(() => {
        requireUser(['admin']);
        return usersDb.filter((u) => u.role === role).map(withCounts);
      }),
    get: (id) =>
      simulateRequest(() => {
        requireUser(['admin']);
        return withCounts(getUser(id));
      }),
    update: (id, changes) =>
      simulateRequest(() => {
        const admin = requireUser(['admin']);
        const user = getUser(id);
        const safe = Object.fromEntries(EDITABLE.filter((k) => changes[k] !== undefined).map((k) => [k, changes[k]]));
        if (safe.phone) {
          safe.phone = normalizePhone(safe.phone);
          if (usersDb.find((u) => u.phone === safe.phone && u.id !== id)) throw mockError('errors.phoneTaken', 409);
        }
        if (safe.farmSizeAcres !== undefined) safe.farmSizeAcres = Number(safe.farmSizeAcres);
        const updated = usersDb.update(id, safe);
        if (role === 'owner') {
          tubeWellsDb
            .filter((tw) => tw.ownerId === id)
            .forEach((tw) => tubeWellsDb.update(tw.id, { ownerName: updated.name, ownerPhone: tw.ownerPhone === user.phone ? updated.phone : tw.ownerPhone }));
        }
        logActivity({ actor: actorOf(admin), action: 'user_updated', target: { type: 'user', id, name: updated.name }, onBehalfOf: { id, name: updated.name } });
        return withCounts(updated);
      }),
    setStatus: (id, status) =>
      simulateRequest(() => {
        const admin = requireUser(['admin']);
        const user = getUser(id);
        const updated = usersDb.update(id, { status });
        logActivity({ actor: actorOf(admin), action: status === 'active' ? 'user_activated' : 'user_deactivated', target: { type: 'user', id, name: user.name } });
        return withCounts(updated);
      }),
  };
}

function makeApi(path) {
  const changed = async (request) => {
    const result = await request;
    emitDataChange('users', 'activity');
    return result;
  };
  return {
    list: () => apiClient.get(`/admin/${path}`),
    get: (id) => apiClient.get(`/admin/${path}/${id}`),
    update: (id, changes) => changed(apiClient.put(`/admin/${path}/${id}`, changes)),
    setStatus: (id, status) => changed(apiClient.patch(`/admin/${path}/${id}/status`, { status })),
  };
}

export const createUserAdminService = (role, path) => (env.useMock ? makeMock(role) : makeApi(path));
