import { api, mutate } from '../api';

/**
 * REAL API – crop profiles.
 * ⚠ PENDING BACKEND CONFIRMATION: every HTTP method, path, request body and response shape
 * below is a placeholder based on the PaaniPact proposal. Confirm each one against the
 * FastAPI Swagger docs (/docs) before switching VITE_USE_MOCK_DATA=false.
 * See BACKEND_INTEGRATION.md.
 */

export const getMyCropProfiles = () => api.get('/crop-profiles');
export const getCropProfile = (id) => api.get(`/crop-profiles/${id}`);
export const createCropProfile = (data) => mutate(api.post('/crop-profiles', data), 'cropProfiles');
export const updateCropProfile = (id, changes) => mutate(api.patch(`/crop-profiles/${id}`, changes), 'cropProfiles');
export const deleteCropProfile = (id) => mutate(api.delete(`/crop-profiles/${id}`), 'cropProfiles');
