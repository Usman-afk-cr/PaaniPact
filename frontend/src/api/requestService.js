import { apiClient } from './apiClient';
import { emitDataChange } from './dataEvents';
import { env } from '../config/env';
import { mockError, nextSequentialId, simulateRequest } from '../mock/mockDb';
import { requestsDb, tubeWellsDb } from '../mock/collections';
import { actorOf, logActivity, maskPhone, notify, requireUser } from '../mock/session';
import { distanceKm } from '../utils/geo';
import { isRequestable } from './tubeWellService';

/**
 * Request service – the tube well access workflow between farmers, owners and admins.
 *
 *   Farmer  creates  → Pending
 *   Owner   accept   → Accepted            reject → Rejected
 *           propose  → Alternative Proposed (new date/time)
 *           complete → Completed (after an Accepted request)
 *   Farmer  acceptProposal → Accepted (with the proposed date/time)
 *   Anyone involved  cancel → Cancelled
 *   Admin   can do all of the above; it is recorded as "on behalf of" the owner/farmer.
 *
 * Expected backend endpoints:
 *   GET   /requests/mine        → Request[]   (farmer)
 *   GET   /requests/incoming    → Request[]   (owner – requests for their tube wells)
 *   GET   /requests             → Request[]   (admin – all)
 *   GET   /requests/:id         → Request
 *   POST  /requests             { tubeWellId, requestedDate, requestedTime, durationHours,
 *                                 waterRequirementAcres, message }      → Request
 *   POST  /requests/:id/actions { action, message?, proposedDate?, proposedTime? } → Request
 */

export const REQUEST_STATUSES = ['Pending', 'Accepted', 'Alternative Proposed', 'Rejected', 'Cancelled', 'Completed'];
export const OPEN_STATUSES = ['Pending', 'Alternative Proposed', 'Accepted'];

/** Allowed actions: which statuses they start from, which roles may do them, and the result. */
const ACTIONS = {
  accept: { from: ['Pending'], roles: ['owner', 'admin'], to: 'Accepted', side: 'owner', log: 'request_accepted' },
  reject: { from: ['Pending', 'Alternative Proposed'], roles: ['owner', 'admin'], to: 'Rejected', side: 'owner', log: 'request_rejected' },
  propose: { from: ['Pending', 'Alternative Proposed'], roles: ['owner', 'admin'], to: 'Alternative Proposed', side: 'owner', log: 'request_proposed' },
  complete: { from: ['Accepted'], roles: ['owner', 'admin'], to: 'Completed', side: 'owner', log: 'request_completed' },
  acceptProposal: { from: ['Alternative Proposed'], roles: ['farmer', 'admin'], to: 'Accepted', side: 'farmer', log: 'request_proposal_accepted' },
  cancel: { from: ['Pending', 'Alternative Proposed', 'Accepted'], roles: ['farmer', 'owner', 'admin'], to: 'Cancelled', side: 'any', log: 'request_cancelled' },
};

/** Which actions the given user may take on a request right now (used to show buttons). */
export function availableActions(request, user) {
  if (!request || !user) return [];
  return Object.entries(ACTIONS)
    .filter(([, rule]) => rule.from.includes(request.status) && rule.roles.includes(user.role))
    .filter(([, rule]) => {
      if (user.role === 'farmer') return request.farmerId === user.id;
      if (user.role === 'owner') return request.ownerId === user.id && rule.side !== 'farmer';
      return true;
    })
    .map(([action]) => action);
}

/** Owners only see a farmer's full phone number once they have accepted the request. */
const CONTACT_VISIBLE = ['Accepted', 'Completed'];
const forOwner = (r) => (CONTACT_VISIBLE.includes(r.status) ? r : { ...r, farmerPhone: maskPhone(r.farmerPhone), contactHidden: true });

const NOTIFY_FARMER = {
  accept: 'requestAccepted',
  reject: 'requestRejected',
  propose: 'requestProposed',
  complete: 'requestCompleted',
  cancel: 'requestCancelled',
};

const mockService = {
  listMine: () =>
    simulateRequest(() => {
      const user = requireUser(['farmer']);
      return requestsDb.filter((r) => r.farmerId === user.id);
    }),

  listIncoming: () =>
    simulateRequest(() => {
      const user = requireUser(['owner']);
      return requestsDb.filter((r) => r.ownerId === user.id).map(forOwner);
    }),

  listAll: () =>
    simulateRequest(() => {
      requireUser(['admin']);
      return requestsDb.all();
    }),

  get: (id) =>
    simulateRequest(() => {
      const user = requireUser();
      const r = requestsDb.getById(id);
      if (user.role === 'farmer' && r.farmerId !== user.id) throw mockError('errors.forbidden', 403);
      if (user.role === 'owner') {
        if (r.ownerId !== user.id) throw mockError('errors.forbidden', 403);
        return forOwner(r);
      }
      return r;
    }),

  create: (data) =>
    simulateRequest(() => {
      const user = requireUser(['farmer']);
      const tw = tubeWellsDb.getById(data.tubeWellId);
      if (!isRequestable(tw)) throw mockError('errors.wellNotAvailable', 409);

      const farmLocation = user.farmLocation ?? null;
      const request = requestsDb.create({
        id: nextSequentialId(requestsDb.all(), 'REQ-', 4),
        farmerId: user.id,
        farmerName: user.name,
        farmerPhone: user.phone,
        farmLocation,
        tubeWellId: tw.id,
        tubeWellName: tw.name,
        ownerId: tw.ownerId,
        ownerName: tw.ownerName,
        distanceKm: farmLocation ? Math.round(distanceKm(farmLocation, tw) * 10) / 10 : null,
        requestedDate: data.requestedDate,
        requestedTime: data.requestedTime,
        durationHours: Number(data.durationHours),
        waterRequirementAcres: Number(data.waterRequirementAcres),
        message: data.message?.trim() ?? '',
        status: 'Pending',
        ownerResponse: null,
        history: [{ status: 'Pending', at: new Date().toISOString(), by: actorOf(user), note: '' }],
      });

      logActivity({ actor: actorOf(user), action: 'request_created', target: { type: 'request', id: request.id, name: tw.id } });
      notify(tw.ownerId, {
        titleKey: 'notifications.newRequestTitle',
        messageKey: 'notifications.newRequestMessage',
        values: { farmer: user.name, tubeWell: tw.name },
        link: '/owner/requests',
      });
      return request;
    }),

  /**
   * Perform a workflow action.
   * @param {string} action  accept | reject | propose | complete | acceptProposal | cancel
   * @param {object} payload { message, proposedDate, proposedTime }
   */
  act: (id, action, payload = {}) =>
    simulateRequest(() => {
      const user = requireUser();
      const rule = ACTIONS[action];
      const r = requestsDb.getById(id);
      if (!rule || !availableActions(r, user).includes(action)) throw mockError('errors.actionNotAllowed', 409);
      if (action === 'propose' && (!payload.proposedDate || !payload.proposedTime)) throw mockError('errors.proposalRequired', 400);

      const now = new Date().toISOString();
      const message = payload.message?.trim() ?? '';

      // Admin acts for the side that would normally do this action – recorded, never hidden.
      let onBehalfOf = null;
      if (user.role === 'admin') {
        const forFarmer = rule.side === 'farmer';
        onBehalfOf = forFarmer ? { id: r.farmerId, name: r.farmerName } : { id: r.ownerId, name: r.ownerName };
      }

      const changes = {
        status: rule.to,
        history: [...r.history, { status: rule.to, at: now, by: actorOf(user), onBehalfOf, note: message }],
      };
      if (rule.side === 'owner' || (action === 'cancel' && user.role !== 'farmer')) {
        changes.ownerResponse = {
          message,
          respondedAt: now,
          ...(action === 'propose' ? { proposedDate: payload.proposedDate, proposedTime: payload.proposedTime } : {}),
        };
      }
      if (action === 'acceptProposal' && r.ownerResponse?.proposedDate) {
        changes.requestedDate = r.ownerResponse.proposedDate;
        changes.requestedTime = r.ownerResponse.proposedTime;
      }

      const updated = requestsDb.update(id, changes);
      logActivity({ actor: actorOf(user), action: rule.log, target: { type: 'request', id, name: r.tubeWellId }, onBehalfOf });

      // Tell the other side.
      const values = { id, tubeWell: r.tubeWellName, farmer: r.farmerName };
      if (user.role !== 'farmer' && NOTIFY_FARMER[action]) {
        const key = NOTIFY_FARMER[action];
        notify(r.farmerId, { type: action === 'accept' || action === 'complete' ? 'success' : 'info', titleKey: `notifications.${key}Title`, messageKey: `notifications.${key}Message`, values, link: `/requests?id=${id}` });
      }
      if (user.role !== 'owner' && (action === 'cancel' || action === 'acceptProposal')) {
        const key = action === 'cancel' ? 'requestCancelledByFarmer' : 'proposalAccepted';
        notify(r.ownerId, { titleKey: `notifications.${key}Title`, messageKey: `notifications.${key}Message`, values, link: '/owner/requests' });
      }
      return user.role === 'owner' ? forOwner(updated) : updated;
    }),
};

const changed = async (request) => {
  const result = await request;
  emitDataChange('requests', 'activity', 'notifications');
  return result;
};

const apiService = {
  listMine: () => apiClient.get('/requests/mine'),
  listIncoming: () => apiClient.get('/requests/incoming'),
  listAll: () => apiClient.get('/requests'),
  get: (id) => apiClient.get(`/requests/${id}`),
  create: (data) => changed(apiClient.post('/requests', data)),
  act: (id, action, payload = {}) => changed(apiClient.post(`/requests/${id}/actions`, { action, ...payload })),
};

export const requestService = env.useMock ? mockService : apiService;
