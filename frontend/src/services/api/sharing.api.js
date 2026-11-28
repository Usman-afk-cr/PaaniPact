import { api, mutate } from '../api';

/**
 * REAL API – water sharing + FairTurn.
 * ⚠ PENDING BACKEND CONFIRMATION: every HTTP method, path, request body and response shape
 * below is a placeholder based on the PaaniPact proposal. Confirm each one against the
 * FastAPI Swagger docs (/docs) before switching VITE_USE_MOCK_DATA=false.
 * See BACKEND_INTEGRATION.md.
 */

export const listSessions = () => api.get('/sharing-sessions');
export const getSession = (id) => api.get(`/sharing-sessions/${id}`);
export const createSession = (data) => mutate(api.post('/sharing-sessions', data), 'sessions', 'slots');
export const approveSession = (id) => mutate(api.post(`/sharing-sessions/${id}/approve`), 'sessions');
export const declineSession = (id, data = {}) => mutate(api.post(`/sharing-sessions/${id}/decline`, data), 'sessions', 'slots');
export const joinSession = (id, data) => mutate(api.post(`/sharing-sessions/${id}/join`, data), 'sessions');
export const leaveSession = (id) => mutate(api.post(`/sharing-sessions/${id}/leave`), 'sessions');
export const cancelSession = (id) => mutate(api.post(`/sharing-sessions/${id}/cancel`), 'sessions', 'slots');
export const runFairTurn = (id) => mutate(api.post(`/sharing-sessions/${id}/fairturn`), 'sessions', 'allocations');
export const recordSessionUsage = (id, data) => mutate(api.post(`/sharing-sessions/${id}/usage`, data), 'sessions', 'usage');
