import { env } from '../config/env';
import * as mock from './mock/sharing.mock';
import * as remote from './api/sharing.api';

/**
 * Water sharing and FairTurn service – the ONLY module components should import for this data.
 *
 * VITE_USE_MOCK_DATA=true  → services/mock/ (in-browser demo data, no network)
 * VITE_USE_MOCK_DATA=false → services/api/  (Axios → FastAPI at VITE_API_BASE_URL)
 * Both implementations expose the same functions and return Promises.
 *
 * Request bodies / response fields marked here describe what the UI uses today. Exact
 * backend methods, paths and schemas are PENDING BACKEND CONFIRMATION (BACKEND_INTEGRATION.md).
 *
 *  listSessions
 *    purpose:  Farmer: open + own sessions; owner: sessions at own wells
 *    input:    –
 *    output:   session[]
 *    endpoint: GET /sharing-sessions  (pending backend confirmation)
 *
 *  getSession
 *    purpose:  Session with allocation, usage and cost report
 *    input:    id
 *    output:   session
 *    endpoint: GET /sharing-sessions/{id}  (pending backend confirmation)
 *
 *  createSession
 *    purpose:  Farmer creates a session on free slots (needs owner approval)
 *    input:    { tubewellId, slotIds[], title, maxParticipants, requestedHours, cropProfileId?, areaAcres?, notes? }
 *    output:   session
 *    endpoint: POST /sharing-sessions  (pending backend confirmation)
 *
 *  approveSession
 *    purpose:  Owner approves
 *    input:    id
 *    output:   session
 *    endpoint: POST /sharing-sessions/{id}/approve  (pending backend confirmation)
 *
 *  declineSession
 *    purpose:  Owner declines
 *    input:    id, { note? }
 *    output:   session
 *    endpoint: POST /sharing-sessions/{id}/decline  (pending backend confirmation)
 *
 *  joinSession
 *    purpose:  Farmer joins an open session
 *    input:    id, { requestedHours, cropProfileId?, areaAcres? }
 *    output:   session
 *    endpoint: POST /sharing-sessions/{id}/join  (pending backend confirmation)
 *
 *  leaveSession
 *    purpose:  Farmer leaves an open session
 *    input:    id
 *    output:   session
 *    endpoint: POST /sharing-sessions/{id}/leave  (pending backend confirmation)
 *
 *  cancelSession
 *    purpose:  Creator or owner cancels
 *    input:    id
 *    output:   session
 *    endpoint: POST /sharing-sessions/{id}/cancel  (pending backend confirmation)
 *
 *  runFairTurn
 *    purpose:  FairTurn allocation (DEMO ALLOCATION in mock mode)
 *    input:    id
 *    output:   allocation { entries[], notes[], totalAvailableHours, totalRequestedHours }
 *    endpoint: POST /sharing-sessions/{id}/fairturn  (pending backend confirmation)
 *
 *  recordSessionUsage
 *    purpose:  Owner records hours used per participant
 *    input:    id, { entries: [{ farmerId, hours, note? }] }
 *    output:   session (Completed)
 *    endpoint: POST /sharing-sessions/{id}/usage  (pending backend confirmation)
 */

const impl = env.useMockData ? mock : remote;

export const sharingService = {
  listSessions: (...args) => impl.listSessions(...args),
  getSession: (...args) => impl.getSession(...args),
  createSession: (...args) => impl.createSession(...args),
  approveSession: (...args) => impl.approveSession(...args),
  declineSession: (...args) => impl.declineSession(...args),
  joinSession: (...args) => impl.joinSession(...args),
  leaveSession: (...args) => impl.leaveSession(...args),
  cancelSession: (...args) => impl.cancelSession(...args),
  runFairTurn: (...args) => impl.runFairTurn(...args),
  recordSessionUsage: (...args) => impl.recordSessionUsage(...args),
};
