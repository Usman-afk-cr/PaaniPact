/**
 * Central place for environment configuration. Nothing else reads import.meta.env directly.
 *
 *   VITE_USE_MOCK_DATA=true   → every service uses its mock implementation (no backend needed)
 *   VITE_USE_MOCK_DATA=false  → services call the FastAPI backend at VITE_API_BASE_URL
 */
const raw = import.meta.env;

export const env = {
  /** true = mock services (default). Only the exact string "false" switches to the real API. */
  useMockData: raw.VITE_USE_MOCK_DATA !== 'false',

  /** FastAPI base URL (no trailing slash). The backend is not available yet – placeholder value. */
  apiBaseUrl: (raw.VITE_API_BASE_URL || 'http://127.0.0.1:8000').replace(/\/+$/, ''),

  /** Timeout for real HTTP requests, in milliseconds. */
  apiTimeout: Number(raw.VITE_API_TIMEOUT) || 15000,

  /** Mock mode only: simulated latency (ms) and failure probability (0–1) to test loading/error states. */
  mockDelay: Number.isFinite(Number(raw.VITE_MOCK_DELAY)) ? Number(raw.VITE_MOCK_DELAY) : 350,
  mockFailureRate: Math.min(Math.max(Number(raw.VITE_MOCK_FAILURE_RATE) || 0, 0), 1),
};
