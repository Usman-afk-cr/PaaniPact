import { apiClient } from './apiClient';
import { env } from '../config/env';
import { simulateRequest } from '../mock/mockDb';
import { activityDb, requestsDb, tubeWellsDb } from '../mock/collections';
import { requireUser } from '../mock/session';

/**
 * Activity log – who did what, and on whose behalf.
 *
 * Expected backend endpoint:
 *   GET /activity?limit=20   → ActivityEntry[]
 *     admin: everything · owner/farmer: entries that involve them
 */

const mockService = {
  list: ({ limit = 50 } = {}) =>
    simulateRequest(() => {
      const user = requireUser();
      let entries = activityDb.all();
      if (user.role !== 'admin') {
        const myWells = new Set(tubeWellsDb.filter((tw) => tw.ownerId === user.id).map((tw) => tw.id));
        const myRequests = new Set(requestsDb.filter((r) => r.farmerId === user.id || r.ownerId === user.id).map((r) => r.id));
        entries = entries.filter(
          (e) =>
            e.actor.id === user.id ||
            e.onBehalfOf?.id === user.id ||
            (e.target.type === 'tubewell' && myWells.has(e.target.id)) ||
            (e.target.type === 'request' && myRequests.has(e.target.id)),
        );
      }
      return [...entries].sort((a, b) => b.at.localeCompare(a.at)).slice(0, limit);
    }),
};

const apiService = {
  list: ({ limit = 50 } = {}) => apiClient.get('/activity', { params: { limit } }),
};

export const activityService = env.useMock ? mockService : apiService;
