import { ApiError, api, authToken } from '../api';

function normalizeUser(user) {
  if (!user) return null;

  return {
    ...user,
    id: String(user.user_id ?? user.id),
    name: user.full_name ?? user.name,
    role: String(user.role ?? '').toLowerCase(),
  };
}

function storeSession(response) {
  if (response?.access_token) {
    authToken.set(response.access_token);
  }
  return normalizeUser(response?.user ?? response);
}

export const login = async ({ email, password }) => {
  const response = await api.post('/auth/login', {
    email: email.trim().toLowerCase(),
    password,
  });
  return storeSession(response);
};

export const register = async (data) => {
  const payload = {
    full_name: data.name.trim(),
    email: data.email.trim().toLowerCase(),
    password: data.password,
    role: data.role === 'owner' ? 'Owner' : 'Farmer',
    phone: data.phone,
  };

  await api.post('/auth/register', payload);

  // Backend registration does not return an access token.
  // Login immediately after successful registration.
  return login({
    email: payload.email,
    password: payload.password,
  });
};

export const logout = async () => {
  authToken.clear();
  return true;
};

export const getCurrentUser = async () => {
  if (!authToken.get()) return null;
  const response = await api.get('/auth/me');
  return normalizeUser(response?.user ?? response);
};

export const updateProfile = async () => {
  throw new ApiError('Profile editing is not supported by the current backend yet.');
};

export const updatePreferences = async () => {
  throw new ApiError('Preferences are not supported by the current backend yet.');
};

export const changePassword = async () => {
  throw new ApiError('Password changes are not supported by the current backend yet.');
};

export const getDemoAccounts = async () => [];

export const loginAsDemo = async () => {
  throw new ApiError('Demo login is only available in mock mode.');
};
