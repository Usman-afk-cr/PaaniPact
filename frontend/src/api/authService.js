import { apiClient, authToken } from './apiClient';
import { emitDataChange } from './dataEvents';
import { env } from '../config/env';
import { mockError, simulateRequest } from '../mock/mockDb';
import { tubeWellsDb, usersDb } from '../mock/collections';
import { DEMO_ACCOUNTS } from '../mock/data/users';
import { actorOf, currentUser, logActivity, notify, publicUser, session } from '../mock/session';
import { normalizePhone } from '../utils/validators';

/**
 * Auth service – login, registration (farmer / tube well owner), logout and the current user.
 *
 * ⚠ PROTOTYPE: mock mode keeps plain-text passwords in localStorage and has no real security.
 * The backend will replace this with proper authentication (hashed passwords, tokens).
 *
 * Expected backend endpoints:
 *   POST /auth/login                { identifier, password }          → { token, user }
 *   POST /auth/register             { role: 'farmer'|'owner', ... }   → { token, user }
 *   POST /auth/logout                                                  → 204
 *   GET  /auth/me                                                      → User
 *   PUT  /users/me                  profile fields                     → User
 *   PUT  /users/me/preferences      preferences object                 → User
 */

const DEFAULT_PREFERENCES = {
  defaultMapRadiusKm: 15,
  shareApproximateLocation: false,
  notifications: { weather: true, irrigation: true, market: false, recommendations: true, requests: true },
};

const findByIdentifier = (identifier = '') => {
  const value = identifier.trim().toLowerCase();
  const phone = normalizePhone(identifier);
  return usersDb.find((u) => u.phone === phone || (u.email && u.email.toLowerCase() === value));
};

function register(role, data) {
  const phone = normalizePhone(data.phone);
  if (usersDb.find((u) => u.phone === phone)) throw mockError('errors.phoneTaken', 409);
  if (data.email && usersDb.find((u) => u.email?.toLowerCase() === data.email.toLowerCase())) throw mockError('errors.emailTaken', 409);

  const user = usersDb.create(
    {
      role,
      status: 'active',
      name: data.name.trim(),
      phone,
      email: data.email?.trim() ?? '',
      password: data.password, // ⚠ mock only
      district: data.district,
      tehsil: data.tehsil,
      village: data.village,
      ...(role === 'farmer'
        ? { farmLocation: data.farmLocation, farmSizeAcres: Number(data.farmSizeAcres), primaryCrops: data.primaryCrops }
        : {}),
      preferences: DEFAULT_PREFERENCES,
    },
    `user-${role}`,
  );

  logActivity({ actor: actorOf(user), action: 'user_registered', target: { type: 'user', id: user.id, name: user.name } });

  // Owners: link tube wells that an admin registered for this phone number earlier,
  // instead of creating duplicate owner records. The owner still has to confirm them.
  if (role === 'owner') {
    const pending = tubeWellsDb.filter((tw) => !tw.ownerId && normalizePhone(tw.ownerPhone) === phone);
    pending.forEach((tw) => tubeWellsDb.update(tw.id, { ownerId: user.id, ownerName: user.name, ownershipStatus: 'pending_verification' }));
    if (pending.length) {
      notify(user.id, {
        type: 'warning',
        titleKey: 'notifications.linkedWellsTitle',
        messageKey: 'notifications.linkedWellsMessage',
        values: { count: pending.length },
        link: '/owner/tube-wells',
      });
    }
  }

  session.set(user.id, true);
  return publicUser(user);
}

const mockService = {
  login: ({ identifier, password, remember = true }) =>
    simulateRequest(() => {
      const user = findByIdentifier(identifier);
      if (!user || user.password !== password) throw mockError('errors.invalidLogin', 401);
      if (user.status !== 'active') throw mockError('errors.accountInactive', 403);
      session.set(user.id, remember);
      return publicUser(user);
    }),

  /** Demo shortcut: log in as one of the demo accounts without typing. */
  loginAsDemo: (userId) =>
    simulateRequest(() => {
      const account = DEMO_ACCOUNTS.find((a) => a.userId === userId);
      const user = usersDb.find((u) => u.id === userId);
      if (!account || !user) throw mockError('errors.notFound', 404);
      if (user.status !== 'active') throw mockError('errors.accountInactive', 403);
      session.set(user.id, true);
      return publicUser(user);
    }),

  registerFarmer: (data) => simulateRequest(() => register('farmer', data)),
  registerOwner: (data) => simulateRequest(() => register('owner', data)),

  logout: () =>
    simulateRequest(() => {
      session.clear();
      return null;
    }),

  getCurrentUser: () => simulateRequest(() => publicUser(currentUser())),

  updateProfile: (changes) =>
    simulateRequest(() => {
      const user = currentUser();
      if (!user) throw mockError('errors.notLoggedIn', 401);
      const phone = changes.phone ? normalizePhone(changes.phone) : user.phone;
      if (usersDb.find((u) => u.phone === phone && u.id !== user.id)) throw mockError('errors.phoneTaken', 409);
      // Never let a profile form change role, status or password.
      // eslint-disable-next-line no-unused-vars
      const { role, status, password, id, ...safe } = changes;
      const updated = usersDb.update(user.id, { ...safe, phone });
      if (user.role === 'owner' && (updated.name !== user.name || updated.phone !== user.phone)) {
        tubeWellsDb
          .filter((tw) => tw.ownerId === user.id)
          .forEach((tw) => tubeWellsDb.update(tw.id, { ownerName: updated.name, ownerPhone: tw.ownerPhone === user.phone ? updated.phone : tw.ownerPhone }));
      }
      return publicUser(updated);
    }),

  updatePreferences: (changes) =>
    simulateRequest(() => {
      const user = currentUser();
      if (!user) throw mockError('errors.notLoggedIn', 401);
      return publicUser(usersDb.update(user.id, { preferences: { ...user.preferences, ...changes } }));
    }),

  getDemoAccounts: () =>
    simulateRequest(() =>
      DEMO_ACCOUNTS.map((account) => {
        const user = usersDb.find((u) => u.id === account.userId);
        return { ...account, name: user?.name ?? '', status: user?.status ?? 'inactive' };
      }),
    ),
};

const withToken = async (request) => {
  const { token, user } = await request;
  if (token) authToken.set(token);
  emitDataChange('users');
  return user;
};

const apiService = {
  login: ({ identifier, password }) => withToken(apiClient.post('/auth/login', { identifier, password })),
  loginAsDemo: () => Promise.reject(new Error('Demo login is only available in mock mode.')),
  registerFarmer: (data) => withToken(apiClient.post('/auth/register', { ...data, role: 'farmer' })),
  registerOwner: (data) => withToken(apiClient.post('/auth/register', { ...data, role: 'owner' })),
  logout: async () => {
    await apiClient.post('/auth/logout').catch(() => null);
    authToken.clear();
    return null;
  },
  getCurrentUser: () => (authToken.get() ? apiClient.get('/auth/me').catch(() => null) : Promise.resolve(null)),
  updateProfile: (changes) => apiClient.put('/users/me', changes),
  updatePreferences: (changes) => apiClient.put('/users/me/preferences', changes),
  getDemoAccounts: () => Promise.resolve([]),
};

export const authService = env.useMock ? mockService : apiService;
