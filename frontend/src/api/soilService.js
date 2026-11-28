import { apiClient } from './apiClient';
import { env } from '../config/env';
import { createCollection, simulateRequest } from '../mock/mockDb';
import { soilReportsSeed } from '../mock/data/soil';

/**
 * Soil service – latest soil test report per field.
 *
 * Expected backend endpoints:
 *   GET /soil/reports       → SoilReport[]
 *   GET /soil/reports/:id   → SoilReport
 */

const reports = createCollection('soil-reports', soilReportsSeed);

const mockService = {
  getReports: () => simulateRequest(() => reports.all()),
  getReport: (id) => simulateRequest(() => reports.getById(id)),
};

const apiService = {
  getReports: () => apiClient.get('/soil/reports'),
  getReport: (id) => apiClient.get(`/soil/reports/${id}`),
};

export const soilService = env.useMock ? mockService : apiService;
