import { apiClient } from './apiClient';
import { env } from '../config/env';
import { createCollection, simulateRequest } from '../mock/mockDb';
import { recommendationsSeed } from '../mock/data/recommendations';

/**
 * Recommendation service – farming advice cards.
 *
 * Expected backend endpoints:
 *   GET   /recommendations       → Recommendation[]
 *   PATCH /recommendations/:id   → Recommendation   (body: { status: "open" | "done" })
 */

const recommendations = createCollection('recommendations', recommendationsSeed);

const mockService = {
  list: () => simulateRequest(() => recommendations.all()),
  updateStatus: (id, status) => simulateRequest(() => recommendations.update(id, { status })),
};

const apiService = {
  list: () => apiClient.get('/recommendations'),
  updateStatus: (id, status) => apiClient.patch(`/recommendations/${id}`, { status }),
};

export const recommendationService = env.useMock ? mockService : apiService;
