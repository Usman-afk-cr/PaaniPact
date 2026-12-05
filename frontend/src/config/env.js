/**
 * Central place for environment configuration. Nothing else reads import.meta.env directly.
 *
 *   VITE_USE_MOCK_DATA=true   → services use their mock implementations by default
 *   VITE_USE_MOCK_DATA=false  → services call FastAPI at VITE_API_BASE_URL
 * Shared-session usage reports and confirmations always use the real backend.
 */
const raw = import.meta.env;

export const env = {
  /** true = mock service defaults. Only the exact string "false" selects the real API globally. */
  useMockData: raw.VITE_USE_MOCK_DATA !== 'false',

  /** FastAPI base URL (no trailing slash). The backend is not available yet – placeholder value. */
  apiBaseUrl: (raw.VITE_API_BASE_URL || 'http://127.0.0.1:8000').replace(/\/+$/, ''),

  /** Timeout for real HTTP requests, in milliseconds. */
  apiTimeout: Number(raw.VITE_API_TIMEOUT) || 15000,

  /** Mock mode only: simulated latency (ms) and failure probability (0–1) to test loading/error states. */
  mockDelay: Number.isFinite(Number(raw.VITE_MOCK_DELAY)) ? Number(raw.VITE_MOCK_DELAY) : 350,
  mockFailureRate: Math.min(Math.max(Number(raw.VITE_MOCK_FAILURE_RATE) || 0, 0), 1),
};
