import { api, mutate } from '../api';

/**
 * REAL API – water usage.
 * ⚠ PENDING BACKEND CONFIRMATION: every HTTP method, path, request body and response shape
 * below is a placeholder based on the PaaniPact proposal. Confirm each one against the
 * FastAPI Swagger docs (/docs) before switching VITE_USE_MOCK_DATA=false.
 * See BACKEND_INTEGRATION.md.
 */

export const getUsage = () => api.get('/water-usage');
export const recordUsage = (data) => mutate(api.post('/water-usage', data), 'usage');
export const confirmUsage = (id) => mutate(api.post(`/water-usage/${id}/confirm`), 'usage');
export const deleteUsage = (id) => mutate(api.delete(`/water-usage/${id}`), 'usage');
