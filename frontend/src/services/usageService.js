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
 * Shared-session usage always uses the persisted FastAPI endpoints below. Legacy booking
 * usage remains behind the existing mock/remote adapter because the database has no booking
 * foreign key in WaterUsageRecords.
 *
 *  getSharedUsageOverview
 *    purpose:  Allocated turns, reports, and confirmation state (farmer: own; owner: own sessions)
 *    input:    –
 *    output:   { usage[], turns[] }
 *    endpoint: GET /sharing/usage
 *
 *  submitSharedUsage
 *    purpose:  Farmer submits actual usage and completes their allocated turn
 *    input:    { participantId, actualMinutes, actualWaterM3?, usageDate, notes? }
 *    output:   persisted usage report
 *    endpoint: POST /sharing/participants/{participantId}/usage
 *
 *  confirmSharedUsage
 *    purpose:  Owner confirms a participant report and finalizes when all turns are confirmed
 *    input:    participantId
 *    output:   participant and session status
 *    endpoint: POST /sharing/participants/{participantId}/usage/confirm
 *
 *  getUsage / recordUsage / confirmUsage / deleteUsage
 *    purpose:  Existing booking-based compatibility API
 */

const impl = env.useMockData ? mock : remote;

export const usageService = {
  getUsage: (...args) => impl.getUsage(...args),
  recordUsage: (...args) => impl.recordUsage(...args),
  confirmUsage: (...args) => impl.confirmUsage(...args),
  deleteUsage: (...args) => impl.deleteUsage(...args),
  getSharedUsageOverview: (...args) => remote.getUsageOverview(...args),
  submitSharedUsage: (...args) => remote.recordUsage(...args),
  confirmSharedUsage: (...args) => remote.confirmUsage(...args),
};
