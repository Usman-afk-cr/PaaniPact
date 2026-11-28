import { env } from '../config/env';
import * as mock from './mock/usage.mock';
import * as remote from './api/usage.api';

/**
 * Water usage service – the ONLY module components should import for this data.
 *
 * VITE_USE_MOCK_DATA=true  → services/mock/ (in-browser demo data, no network)
 * VITE_USE_MOCK_DATA=false → services/api/  (Axios → FastAPI at VITE_API_BASE_URL)
 * Both implementations expose the same functions and return Promises.
 *
 * Request bodies / response fields marked here describe what the UI uses today. Exact
 * backend methods, paths and schemas are PENDING BACKEND CONFIRMATION (BACKEND_INTEGRATION.md).
 *
 *  getUsage
 *    purpose:  Usage records (farmer: own; owner: own wells)
 *    input:    –
 *    output:   usage[]
 *    endpoint: GET /water-usage  (pending backend confirmation)
 *
 *  recordUsage
 *    purpose:  Record usage for a booking (owner = confirmed, farmer = self-reported)
 *    input:    { bookingId, hours, date?, note? }
 *    output:   usage
 *    endpoint: POST /water-usage  (pending backend confirmation)
 *
 *  confirmUsage
 *    purpose:  Owner confirms a self-reported record
 *    input:    id
 *    output:   usage
 *    endpoint: POST /water-usage/{id}/confirm  (pending backend confirmation)
 *
 *  deleteUsage
 *    purpose:  Delete a record
 *    input:    id
 *    output:   true
 *    endpoint: DELETE /water-usage/{id}  (pending backend confirmation)
 */

const impl = env.useMockData ? mock : remote;

export const usageService = {
  getUsage: (...args) => impl.getUsage(...args),
  recordUsage: (...args) => impl.recordUsage(...args),
  confirmUsage: (...args) => impl.confirmUsage(...args),
  deleteUsage: (...args) => impl.deleteUsage(...args),
};
