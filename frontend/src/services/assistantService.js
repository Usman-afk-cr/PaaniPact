import { env } from '../config/env';
import * as mock from './mock/misc.mock';
import * as remote from './api/misc.api';

/**
 * AI search assistant (simulated in mock mode) service – the ONLY module components should import for this data.
 *
 * VITE_USE_MOCK_DATA=true  → services/mock/ (in-browser demo data, no network)
 * VITE_USE_MOCK_DATA=false → services/api/  (Axios → FastAPI at VITE_API_BASE_URL)
 * Both implementations expose the same functions and return Promises.
 *
 * Request bodies / response fields marked here describe what the UI uses today. Exact
 * backend methods, paths and schemas are PENDING BACKEND CONFIRMATION (BACKEND_INTEGRATION.md).
 *
 *  askAssistant
 *    purpose:  Answer a question; tubewell answers come from stored records
 *    input:    message: string
 *    output:   { answer, tubewells[], followUps[], grounded, simulated }
 *    endpoint: POST /assistant/ask  (pending backend confirmation)
 */

const impl = env.useMockData ? mock : remote;

export const assistantService = {
  askAssistant: (...args) => impl.askAssistant(...args),
};
