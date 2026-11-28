import { env } from '../config/env';
import * as mock from './mock/availability.mock';
import * as remote from './api/availability.api';

/**
 * Availability slots service – the ONLY module components should import for this data.
 *
 * VITE_USE_MOCK_DATA=true  → services/mock/ (in-browser demo data, no network)
 * VITE_USE_MOCK_DATA=false → services/api/  (Axios → FastAPI at VITE_API_BASE_URL)
 * Both implementations expose the same functions and return Promises.
 *
 * Request bodies / response fields marked here describe what the UI uses today. Exact
 * backend methods, paths and schemas are PENDING BACKEND CONFIRMATION (BACKEND_INTEGRATION.md).
 *
 *  getSlots
 *    purpose:  Slots of a tubewell with live state (open/requested/booked/shared/blocked)
 *    input:    tubewellId, { from?, to? }
 *    output:   slot[]
 *    endpoint: GET /tubewells/{id}/availability  (pending backend confirmation)
 *
 *  addSlots
 *    purpose:  Publish slots for dates and a time window (owner)
 *    input:    { tubewellId, dates[], startTime, endTime, slotHours }
 *    output:   { created, skipped }
 *    endpoint: POST /tubewells/{id}/availability  (pending backend confirmation)
 *
 *  setSlotStatus
 *    purpose:  Block or reopen a slot (owner)
 *    input:    slotId, 'open' | 'blocked'
 *    output:   slot
 *    endpoint: PATCH /availability/{slotId}  (pending backend confirmation)
 *
 *  deleteSlot
 *    purpose:  Delete a free slot (owner)
 *    input:    slotId
 *    output:   true
 *    endpoint: DELETE /availability/{slotId}  (pending backend confirmation)
 */

const impl = env.useMockData ? mock : remote;

export const availabilityService = {
  getSlots: (...args) => impl.getSlots(...args),
  addSlots: (...args) => impl.addSlots(...args),
  setSlotStatus: (...args) => impl.setSlotStatus(...args),
  deleteSlot: (...args) => impl.deleteSlot(...args),
};
