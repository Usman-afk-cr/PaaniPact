import { apiClient } from './apiClient';
import { env } from '../config/env';
import { simulateRequest } from '../mock/mockDb';
import { weatherSeed } from '../mock/data/weather';

/**
 * Weather service – current conditions, 7-day forecast and alerts.
 *
 * Expected backend endpoint:
 *   GET /weather?location=<district>  → { location, updatedAt, current, forecast[], alerts[] }
 */

const mockService = {
  // Read-only and rebuilt on each page load, so forecast dates always start "today".
  getWeather: () => simulateRequest(() => weatherSeed),
};

const apiService = {
  getWeather: ({ location } = {}) => apiClient.get('/weather', { params: { location } }),
};

export const weatherService = env.useMock ? mockService : apiService;
