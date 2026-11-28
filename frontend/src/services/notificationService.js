import { env } from '../config/env';
import * as mock from './mock/misc.mock';
import * as remote from './api/misc.api';

/**
 * Notifications service – the ONLY module components should import for this data.
 *
 * VITE_USE_MOCK_DATA=true  → services/mock/ (in-browser demo data, no network)
 * VITE_USE_MOCK_DATA=false → services/api/  (Axios → FastAPI at VITE_API_BASE_URL)
 * Both implementations expose the same functions and return Promises.
 *
 * Request bodies / response fields marked here describe what the UI uses today. Exact
 * backend methods, paths and schemas are PENDING BACKEND CONFIRMATION (BACKEND_INTEGRATION.md).
 *
 *  getNotifications
 *    purpose:  Current user's notifications
 *    input:    –
 *    output:   notification[]
 *    endpoint: GET /notifications  (pending backend confirmation)
 *
 *  markNotificationRead
 *    purpose:  Mark one read
 *    input:    id
 *    output:   notification
 *    endpoint: POST /notifications/{id}/read  (pending backend confirmation)
 *
 *  markAllNotificationsRead
 *    purpose:  Mark all read
 *    input:    –
 *    output:   true
 *    endpoint: POST /notifications/read-all  (pending backend confirmation)
 */

const impl = env.useMockData ? mock : remote;

export const notificationService = {
  getNotifications: (...args) => impl.getNotifications(...args),
  markNotificationRead: (...args) => impl.markNotificationRead(...args),
  markAllNotificationsRead: (...args) => impl.markAllNotificationsRead(...args),
};
