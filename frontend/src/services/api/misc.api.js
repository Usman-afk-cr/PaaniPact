import { api, mutate } from '../api';

/**
 * REAL API – weather, notifications, assistant.
 * ⚠ PENDING BACKEND CONFIRMATION: every HTTP method, path, request body and response shape
 * below is a placeholder based on the PaaniPact proposal. Confirm each one against the
 * FastAPI Swagger docs (/docs) before switching VITE_USE_MOCK_DATA=false.
 * See BACKEND_INTEGRATION.md.
 */

export const getWeather = () => api.get('/weather');
export const getNotifications = () => api.get('/notifications');
export const markNotificationRead = (id) => mutate(api.post(`/notifications/${id}/read`), 'notifications');
export const markAllNotificationsRead = () => mutate(api.post('/notifications/read-all'), 'notifications');
export const askAssistant = (message) => api.post('/assistant/ask', { message });
