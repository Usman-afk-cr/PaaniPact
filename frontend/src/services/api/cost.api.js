import { api, mutate } from '../api';

/**
 * REAL API – FairCost reports.
 * ⚠ PENDING BACKEND CONFIRMATION: every HTTP method, path, request body and response shape
 * below is a placeholder based on the PaaniPact proposal. Confirm each one against the
 * FastAPI Swagger docs (/docs) before switching VITE_USE_MOCK_DATA=false.
 * See BACKEND_INTEGRATION.md.
 */

export const getCostReports = () => api.get('/faircost/reports');
export const getCostReport = (id) => api.get(`/faircost/reports/${id}`);
export const generateCostReport = (sessionId, data) => mutate(api.post(`/sharing-sessions/${sessionId}/faircost`, data), 'costReports', 'sessions');
