import { env } from '../config/env';
import * as mock from './mock/auth.mock';
import * as remote from './api/auth.api';

/**
 * Authentication and profile service – the ONLY module components should import for this data.
 *
 * VITE_USE_MOCK_DATA=true  → services/mock/ (in-browser demo data, no network)
 * VITE_USE_MOCK_DATA=false → services/api/  (Axios → FastAPI at VITE_API_BASE_URL)
 * Both implementations expose the same functions and return Promises.
 *
 * Request bodies / response fields marked here describe what the UI uses today. Exact
 * backend methods, paths and schemas are PENDING BACKEND CONFIRMATION (BACKEND_INTEGRATION.md).
 *
 *  login
 *    purpose:  Log in with phone + password
 *    input:    { phone, password, remember? }
 *    output:   user (without password)
 *    endpoint: POST /auth/login  (pending backend confirmation)
 *
 *  register
 *    purpose:  Create a farmer or owner account and log in
 *    input:    { role, name, phone, password, district, tehsil, village, farmLocation?, farmSizeAcres? }
 *    output:   user
 *    endpoint: POST /auth/register  (pending backend confirmation)
 *
 *  logout
 *    purpose:  End the session
 *    input:    –
 *    output:   true
 *    endpoint: client-side token removal (server endpoint TBD)  (pending backend confirmation)
 *
 *  getCurrentUser
 *    purpose:  Restore the logged-in user
 *    input:    –
 *    output:   user | null
 *    endpoint: GET /auth/me  (pending backend confirmation)
 *
 *  updateProfile
 *    purpose:  Edit the current user profile
 *    input:    partial user
 *    output:   user
 *    endpoint: PATCH /users/me  (pending backend confirmation)
 *
 *  updatePreferences
 *    purpose:  Edit notification/search preferences
 *    input:    partial preferences
 *    output:   user
 *    endpoint: PATCH /users/me/preferences  (pending backend confirmation)
 *
 *  changePassword
 *    purpose:  Change password
 *    input:    { currentPassword, newPassword }
 *    output:   true
 *    endpoint: POST /auth/change-password  (pending backend confirmation)
 *
 *  getDemoAccounts
 *    purpose:  Demo credentials (mock mode only; [] in API mode)
 *    input:    –
 *    output:   [{ role, phone, password }]
 *    endpoint: none – mock only  (pending backend confirmation)
 *
 *  loginAsDemo
 *    purpose:  One-click demo login (mock mode only)
 *    input:    role: 'farmer' | 'owner'
 *    output:   user
 *    endpoint: none – mock only  (pending backend confirmation)
 */

const impl = env.useMockData ? mock : remote;

export const authService = {
  login: (...args) => impl.login(...args),
  register: (...args) => impl.register(...args),
  logout: (...args) => impl.logout(...args),
  getCurrentUser: (...args) => impl.getCurrentUser(...args),
  updateProfile: (...args) => impl.updateProfile(...args),
  updatePreferences: (...args) => impl.updatePreferences(...args),
  changePassword: (...args) => impl.changePassword(...args),
  getDemoAccounts: (...args) => impl.getDemoAccounts(...args),
  loginAsDemo: (...args) => impl.loginAsDemo(...args),
};
