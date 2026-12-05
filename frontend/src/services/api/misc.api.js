import { api } from '../api';

export const getWeather = ({ latitude, longitude, location } = {}) =>
  api.get('/weather', {
    params: {
      latitude: latitude ?? 33.6844,
      longitude: longitude ?? 73.0479,
      location: location ?? 'Islamabad',
    },
  });

export const getNotifications = async () => [];
export const markNotificationRead = async () => null;
export const markAllNotificationsRead = async () => null;
export const askAssistant = (message) => api.post('/assistant/ask', { message });
