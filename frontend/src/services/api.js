import axios from 'axios';
import { env } from '../config/env';
import { emitDataChange } from './dataEvents';

/**
 * Central Axios client for the FastAPI backend.
 *
 * - baseURL comes from VITE_API_BASE_URL (default http://127.0.0.1:8000).
 * - Adds `Authorization: Bearer <token>` when a token is stored.
 * - Turns every failure into an ApiError with a readable message.
 *
 * Only the modules in src/services/api/ use this client – components never call it directly.
 * In mock mode (VITE_USE_MOCK_DATA=true) it is never used, so nothing contacts the backend.
 */

const TOKEN_KEY = 'paanipact-auth-token';

export class ApiError extends Error {
  constructor(message, { status = 0, data = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

export const authToken = {
  get: () => {
    try {
      return localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },
  set: (token) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

export const api = axios.create({
  baseURL: env.apiBaseUrl,
  timeout: env.apiTimeout,
  headers: { Accept: 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = authToken.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    if (error.response) {
      const { status, data } = error.response;
      // FastAPI usually returns { detail: "…" } or { detail: [{ msg }] } for validation errors.
      const detail = Array.isArray(data?.detail) ? data.detail.map((d) => d.msg).join(', ') : data?.detail;
      return Promise.reject(new ApiError(detail || data?.message || `Request failed with status ${status}`, { status, data }));
    }
    if (error.code === 'ECONNABORTED') return Promise.reject(new ApiError('The server took too long to respond. Please try again.'));
    return Promise.reject(new ApiError('Could not reach the server. Check that the backend is running.'));
  },
);

/** Runs an API mutation and announces which collections changed so screens refresh. */
export async function mutate(request, ...collections) {
  const result = await request;
  emitDataChange(...collections);
  return result;
}
