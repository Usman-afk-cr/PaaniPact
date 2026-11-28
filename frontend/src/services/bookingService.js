import { env } from '../config/env';
import * as mock from './mock/booking.mock';
import * as remote from './api/booking.api';

/**
 * Bookings service – the ONLY module components should import for this data.
 *
 * VITE_USE_MOCK_DATA=true  → services/mock/ (in-browser demo data, no network)
 * VITE_USE_MOCK_DATA=false → services/api/  (Axios → FastAPI at VITE_API_BASE_URL)
 * Both implementations expose the same functions and return Promises.
 *
 * Request bodies / response fields marked here describe what the UI uses today. Exact
 * backend methods, paths and schemas are PENDING BACKEND CONFIRMATION (BACKEND_INTEGRATION.md).
 *
 *  createBooking
 *    purpose:  Farmer requests back-to-back slots
 *    input:    { tubewellId, slotIds[], cropProfileId?, areaAcres?, message? }
 *    output:   booking (status Pending)
 *    endpoint: POST /bookings  (pending backend confirmation)
 *
 *  getMyBookings
 *    purpose:  Farmer's bookings
 *    input:    –
 *    output:   booking[]
 *    endpoint: GET /bookings/me  (pending backend confirmation)
 *
 *  getOwnerBookings
 *    purpose:  Booking requests for the owner's tubewells
 *    input:    –
 *    output:   booking[] with conflicts count
 *    endpoint: GET /owners/me/bookings  (pending backend confirmation)
 *
 *  getBooking
 *    purpose:  One booking
 *    input:    id
 *    output:   booking
 *    endpoint: GET /bookings/{id}  (pending backend confirmation)
 *
 *  acceptBooking
 *    purpose:  Owner accepts; other pending requests for the same slot are rejected
 *    input:    id, { note? }
 *    output:   { booking, autoRejected[] }
 *    endpoint: POST /bookings/{id}/accept  (pending backend confirmation)
 *
 *  rejectBooking
 *    purpose:  Owner rejects
 *    input:    id, { note? }
 *    output:   booking
 *    endpoint: POST /bookings/{id}/reject  (pending backend confirmation)
 *
 *  cancelBooking
 *    purpose:  Farmer cancels a pending/accepted booking
 *    input:    id, { note? }
 *    output:   booking
 *    endpoint: POST /bookings/{id}/cancel  (pending backend confirmation)
 *
 *  completeBooking
 *    purpose:  Owner completes and records hours used
 *    input:    id, { hoursUsed, note? }
 *    output:   booking
 *    endpoint: POST /bookings/{id}/complete  (pending backend confirmation)
 */

const impl = env.useMockData ? mock : remote;

export const bookingService = {
  createBooking: (...args) => impl.createBooking(...args),
  getMyBookings: (...args) => impl.getMyBookings(...args),
  getOwnerBookings: (...args) => impl.getOwnerBookings(...args),
  getBooking: (...args) => impl.getBooking(...args),
  acceptBooking: (...args) => impl.acceptBooking(...args),
  rejectBooking: (...args) => impl.rejectBooking(...args),
  cancelBooking: (...args) => impl.cancelBooking(...args),
  completeBooking: (...args) => impl.completeBooking(...args),
};
