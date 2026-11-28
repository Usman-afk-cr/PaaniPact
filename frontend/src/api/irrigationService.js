import { apiClient } from './apiClient';
import { env } from '../config/env';
import { createCollection, createDocument, simulateRequest } from '../mock/mockDb';
import {
  irrigationSchedulesSeed,
  irrigationStatusSeed,
  irrigationZonesSeed,
  waterUsageSeed,
} from '../mock/data/irrigation';

/**
 * Irrigation service – system status, field moisture, water usage and schedules.
 *
 * Expected backend endpoints:
 *   GET    /irrigation/overview        → { status, zones[], waterUsage[] }
 *   GET    /irrigation/schedules       → Schedule[]
 *   POST   /irrigation/schedules       → Schedule
 *   PUT    /irrigation/schedules/:id   → Schedule
 *   DELETE /irrigation/schedules/:id   → 204
 */

const status = createDocument('irrigation-status', irrigationStatusSeed);
const zones = createCollection('irrigation-zones', irrigationZonesSeed);
const schedules = createCollection('irrigation-schedules', irrigationSchedulesSeed);

const mockService = {
  getOverview: () =>
    simulateRequest(() => ({ status: status.get(), zones: zones.all(), waterUsage: waterUsageSeed })),
  listSchedules: () => simulateRequest(() => schedules.all()),
  createSchedule: (data) => simulateRequest(() => schedules.create(data, 'sched')),
  updateSchedule: (id, data) => simulateRequest(() => schedules.update(id, data)),
  deleteSchedule: (id) => simulateRequest(() => schedules.remove(id)),
};

const apiService = {
  getOverview: () => apiClient.get('/irrigation/overview'),
  listSchedules: () => apiClient.get('/irrigation/schedules'),
  createSchedule: (data) => apiClient.post('/irrigation/schedules', data),
  updateSchedule: (id, data) => apiClient.put(`/irrigation/schedules/${id}`, data),
  deleteSchedule: (id) => apiClient.delete(`/irrigation/schedules/${id}`),
};

export const irrigationService = env.useMock ? mockService : apiService;
