import { api, mutate } from '../api';

/**
 * REAL API – AquaCrop simulation.
 * ⚠ PENDING BACKEND CONFIRMATION: every HTTP method, path, request body and response shape
 * below is a placeholder based on the PaaniPact proposal. Confirm each one against the
 * FastAPI Swagger docs (/docs) before switching VITE_USE_MOCK_DATA=false.
 * See BACKEND_INTEGRATION.md.
 */

export const getSimulationDefaults = () => api.get('/aquacrop/defaults');
export const runSimulation = (data) => mutate(api.post('/aquacrop/simulate', data), 'aquacropRuns');
export const getSimulationHistory = () => api.get('/aquacrop/runs');
