import { env } from '../config/env';
import * as mock from './mock/sharing.mock';
import * as remote from './api/sharing.api';

/**
 * Water sharing and FairTurn service – the ONLY module components should import for this data.
 *
 * VITE_USE_MOCK_DATA=true  → services/mock/ (in-browser demo data, no network)
 * VITE_USE_MOCK_DATA=false → services/api/  (Axios → FastAPI at VITE_API_BASE_URL)
 * Both implementations expose the same functions and return Promises.
 * Shared-session usage confirmation is always handled by the real backend.
 *
 * Request bodies / response fields marked here describe what the UI uses today.
 *
 *  listSessions
 *    purpose:  Farmer: open + own sessions; owner: sessions at own wells
 *    input:    –
 *    output:   session[]
 *    endpoint: GET /sharing/my-sessions (owner); GET /sharing/open and /sharing/my-participation (farmer)
 *
 *  getSession
 *    purpose:  Session with allocation, usage and cost report
 *    input:    id
 *    output:   session
 *    endpoint: GET /sharing/sessions/{id}; GET /sharing/sessions/{id}/allocation when allocated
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
 *    output:   persisted participation
 *    endpoint: POST /sharing/sessions/{id}/join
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
 *    purpose:  Persisted FairTurn allocation
 *    input:    id
 *    output:   allocation { participants[], entries[], ... }
 *    endpoint: POST /sharing/sessions/{id}/allocate
 *
 *  confirmParticipantUsage
 *    purpose:  Owner confirms a Farmer's submitted turn report
 *    input:    participantId
 *    output:   participant status and possible session completion
 *    endpoint: POST /sharing/participants/{participantId}/usage/confirm
 *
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
  confirmParticipantUsage: (...args) => remote.confirmParticipantUsage(...args),
};
