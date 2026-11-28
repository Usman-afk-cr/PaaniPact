import { env } from '../config/env';
import * as mock from './mock/aquaCrop.mock';
import * as remote from './api/aquaCrop.api';

/**
 * AquaCrop insights service – the ONLY module components should import for this data.
 *
 * VITE_USE_MOCK_DATA=true  → services/mock/ (in-browser demo data, no network)
 * VITE_USE_MOCK_DATA=false → services/api/  (Axios → FastAPI at VITE_API_BASE_URL)
 * Both implementations expose the same functions and return Promises.
 *
 * Request bodies / response fields marked here describe what the UI uses today. Exact
 * backend methods, paths and schemas are PENDING BACKEND CONFIRMATION (BACKEND_INTEGRATION.md).
 *
 *  getSimulationDefaults
 *    purpose:  Suggested ET0 and rainfall inputs
 *    input:    –
 *    output:   { et0, rainfallLast7DaysMm, rainfallForecastMm[] }
 *    endpoint: GET /aquacrop/defaults  (pending backend confirmation)
 *
 *  runSimulation
 *    purpose:  Irrigation need estimate (DEMO SIMULATION in mock mode)
 *    input:    { cropProfileId, soilMoisture, et0, rainfallLast7DaysMm, rainfallForecastMm[], tubewellId? }
 *    output:   run { id, inputs, result }
 *    endpoint: POST /aquacrop/simulate  (pending backend confirmation)
 *
 *  getSimulationHistory
 *    purpose:  Previous runs
 *    input:    –
 *    output:   run[]
 *    endpoint: GET /aquacrop/runs  (pending backend confirmation)
 */

const impl = env.useMockData ? mock : remote;

export const aquaCropService = {
  getSimulationDefaults: (...args) => impl.getSimulationDefaults(...args),
  runSimulation: (...args) => impl.runSimulation(...args),
  getSimulationHistory: (...args) => impl.getSimulationHistory(...args),
};
