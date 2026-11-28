import { env } from '../config/env';
import * as mock from './mock/tubewell.mock';
import * as remote from './api/tubewell.api';

/**
 * Tubewells service – the ONLY module components should import for this data.
 *
 * VITE_USE_MOCK_DATA=true  → services/mock/ (in-browser demo data, no network)
 * VITE_USE_MOCK_DATA=false → services/api/  (Axios → FastAPI at VITE_API_BASE_URL)
 * Both implementations expose the same functions and return Promises.
 *
 * Request bodies / response fields marked here describe what the UI uses today. Exact
 * backend methods, paths and schemas are PENDING BACKEND CONFIRMATION (BACKEND_INTEGRATION.md).
 *
 *  getNearbyTubewells
 *    purpose:  Listed tubewells near a point with filters
 *    input:    { lat?, lng?, radiusKm?, search?, status?, powerSource?, maxPrice?, sort? }
 *    output:   tubewell[] with distanceKm, openSlotCount, nextOpenSlot
 *    endpoint: GET /tubewells/nearby  (pending backend confirmation)
 *
 *  getTubewell
 *    purpose:  One tubewell
 *    input:    id, origin? { lat, lng }
 *    output:   tubewell
 *    endpoint: GET /tubewells/{id}  (pending backend confirmation)
 *
 *  getMyTubewells
 *    purpose:  Owner's tubewells with booking counts
 *    input:    –
 *    output:   tubewell[] with pendingRequests, acceptedBookings
 *    endpoint: GET /owners/me/tubewells  (pending backend confirmation)
 *
 *  createTubewell
 *    purpose:  Register a tubewell (owner)
 *    input:    { name, lat, lng, address, status, waterLevel, pricePerHour, flowRateCusec, powerSource, depthFt, operatingHours{open,close}, notes, isListed }
 *    output:   tubewell
 *    endpoint: POST /tubewells  (pending backend confirmation)
 *
 *  updateTubewell
 *    purpose:  Edit own tubewell
 *    input:    id, partial tubewell
 *    output:   tubewell
 *    endpoint: PATCH /tubewells/{id}  (pending backend confirmation)
 *
 *  deleteTubewell
 *    purpose:  Delete own tubewell (no open bookings)
 *    input:    id
 *    output:   true
 *    endpoint: DELETE /tubewells/{id}  (pending backend confirmation)
 */

const impl = env.useMockData ? mock : remote;

export const tubewellService = {
  getNearbyTubewells: (...args) => impl.getNearbyTubewells(...args),
  getTubewell: (...args) => impl.getTubewell(...args),
  getMyTubewells: (...args) => impl.getMyTubewells(...args),
  createTubewell: (...args) => impl.createTubewell(...args),
  updateTubewell: (...args) => impl.updateTubewell(...args),
  deleteTubewell: (...args) => impl.deleteTubewell(...args),
};
