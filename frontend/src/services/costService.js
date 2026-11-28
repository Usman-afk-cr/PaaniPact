import { env } from '../config/env';
import * as mock from './mock/cost.mock';
import * as remote from './api/cost.api';

/**
 * FairCost reports service – the ONLY module components should import for this data.
 *
 * VITE_USE_MOCK_DATA=true  → services/mock/ (in-browser demo data, no network)
 * VITE_USE_MOCK_DATA=false → services/api/  (Axios → FastAPI at VITE_API_BASE_URL)
 * Both implementations expose the same functions and return Promises.
 *
 * Request bodies / response fields marked here describe what the UI uses today. Exact
 * backend methods, paths and schemas are PENDING BACKEND CONFIRMATION (BACKEND_INTEGRATION.md).
 *
 *  getCostReports
 *    purpose:  Reports (farmer: those with their share; owner: own wells)
 *    input:    –
 *    output:   report[]
 *    endpoint: GET /faircost/reports  (pending backend confirmation)
 *
 *  getCostReport
 *    purpose:  One report
 *    input:    id
 *    output:   report
 *    endpoint: GET /faircost/reports/{id}  (pending backend confirmation)
 *
 *  generateCostReport
 *    purpose:  Split session costs by hours (DEMO DATA in mock mode)
 *    input:    sessionId, { components: [{ label, amount }] }
 *    output:   report { components, totalCost, totalHours, costPerHour, lines[] }
 *    endpoint: POST /sharing-sessions/{id}/faircost  (pending backend confirmation)
 */

const impl = env.useMockData ? mock : remote;

export const costService = {
  getCostReports: (...args) => impl.getCostReports(...args),
  getCostReport: (...args) => impl.getCostReport(...args),
  generateCostReport: (...args) => impl.generateCostReport(...args),
};
