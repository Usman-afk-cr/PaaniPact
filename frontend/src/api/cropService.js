import { apiClient } from './apiClient';
import { emitDataChange } from './dataEvents';
import { env } from '../config/env';
import { mockError, simulateRequest } from '../mock/mockDb';
import { cropsDb } from '../mock/collections';
import { requireUser } from '../mock/session';

/**
 * Crop service – list, view, add, edit and delete the logged-in farmer's crops.
 *
 * Expected backend endpoints (scoped to the logged-in farmer):
 *   GET    /crops            → Crop[]
 *   GET    /crops/:id        → Crop
 *   POST   /crops            → Crop      (body: Crop without id)
 *   PUT    /crops/:id        → Crop      (body: full Crop)
 *   DELETE /crops/:id        → 204
 */

const ownCrop = (id) => {
  const user = requireUser(['farmer']);
  const crop = cropsDb.getById(id);
  if (crop.farmerId !== user.id) throw mockError('errors.forbidden', 403);
  return crop;
};

const mockService = {
  list: () =>
    simulateRequest(() => {
      const user = requireUser(['farmer']);
      return cropsDb.filter((c) => c.farmerId === user.id);
    }),
  getById: (id) => simulateRequest(() => ownCrop(id)),
  create: (data) =>
    simulateRequest(() => {
      const user = requireUser(['farmer']);
      return cropsDb.create({ ...data, farmerId: user.id }, 'crop');
    }),
  update: (id, data) =>
    simulateRequest(() => {
      ownCrop(id);
      return cropsDb.update(id, data);
    }),
  remove: (id) =>
    simulateRequest(() => {
      ownCrop(id);
      return cropsDb.remove(id);
    }),
};

const changed = async (request) => {
  const result = await request;
  emitDataChange('crops');
  return result;
};

const apiService = {
  list: () => apiClient.get('/crops'),
  getById: (id) => apiClient.get(`/crops/${id}`),
  create: (data) => changed(apiClient.post('/crops', data)),
  update: (id, data) => changed(apiClient.put(`/crops/${id}`, data)),
  remove: (id) => changed(apiClient.delete(`/crops/${id}`)),
};

export const cropService = env.useMock ? mockService : apiService;
