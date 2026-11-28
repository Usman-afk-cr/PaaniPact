import { db } from '../../mocks/store';
import { DEMO_ACCOUNTS } from '../../mocks/users';
import { mockError, simulateRequest } from '../../mocks/mockDb';
import { mockSession, publicUser, requireUser } from '../../mocks/session';
import { nextSequentialId } from '../../mocks/mockDb';

/** MOCK authentication – only active while VITE_USE_MOCK_DATA=true. */

const findByPhone = (phone) => db.users.find((u) => u.phone === phone);

export const login = ({ phone, password, remember = false }) =>
  simulateRequest(() => {
    const user = findByPhone(phone);
    if (!user || user.password !== password) throw mockError('Incorrect phone number or password.', 401);
    if (user.status !== 'active') throw mockError('This account is inactive.', 403);
    mockSession.set(user.id, remember);
    return publicUser(user);
  });

export const loginAsDemo = (role) =>
  simulateRequest(() => {
    const account = DEMO_ACCOUNTS.find((a) => a.role === role);
    const user = account && db.users.find((u) => u.id === account.userId);
    if (!user) throw mockError('Demo account not found. Try "Reset demo data" in Settings.', 404);
    mockSession.set(user.id, false);
    return publicUser(user);
  });

export const getDemoAccounts = () => Promise.resolve(DEMO_ACCOUNTS.map(({ role, phone, password }) => ({ role, phone, password })));

export const register = (data) =>
  simulateRequest(() => {
    if (findByPhone(data.phone)) throw mockError('An account with this phone number already exists.', 409);
    const prefix = `user-${data.role}-`;
    const id = nextSequentialId(db.users.filter((u) => u.role === data.role), prefix, 1);
    const user = db.users.create({
      id,
      role: data.role,
      name: data.name.trim(),
      phone: data.phone,
      email: data.email?.trim() ?? '',
      password: data.password,
      status: 'active',
      district: data.district,
      tehsil: data.tehsil ?? '',
      village: data.village?.trim() ?? '',
      ...(data.role === 'farmer'
        ? { farmLocation: data.farmLocation ?? null, farmSizeAcres: Number(data.farmSizeAcres) || 0 }
        : {}),
      preferences: { defaultRadiusKm: 15, notifyBookings: true, notifySharing: true, notifyWeather: true },
    });
    mockSession.set(user.id, false);
    return publicUser(user);
  });

export const logout = () =>
  simulateRequest(() => {
    mockSession.clear();
    return true;
  });

export const getCurrentUser = () =>
  simulateRequest(() => {
    const id = mockSession.get();
    if (!id) return null;
    const user = db.users.find((u) => u.id === id);
    if (!user || user.status !== 'active') {
      mockSession.clear();
      return null;
    }
    return publicUser(user);
  });

export const updateProfile = (changes) =>
  simulateRequest(() => {
    const user = requireUser();
    if (changes.phone && changes.phone !== user.phone && findByPhone(changes.phone)) throw mockError('Another account already uses this phone number.', 409);
    const allowed = ['name', 'phone', 'email', 'district', 'tehsil', 'village', 'farmLocation', 'farmSizeAcres'];
    const clean = Object.fromEntries(Object.entries(changes).filter(([key]) => allowed.includes(key)));
    if ('farmSizeAcres' in clean) clean.farmSizeAcres = Number(clean.farmSizeAcres) || 0;
    const updated = db.users.update(user.id, clean);
    // Keep the owner's name/phone on their tubewells in sync.
    if (user.role === 'owner' && (clean.name || clean.phone)) {
      db.tubewells.filter((t) => t.ownerId === user.id).forEach((t) => db.tubewells.update(t.id, { ownerName: updated.name, ownerPhone: updated.phone }));
    }
    return publicUser(updated);
  });

export const updatePreferences = (changes) =>
  simulateRequest(() => {
    const user = requireUser();
    return publicUser(db.users.update(user.id, { preferences: { ...user.preferences, ...changes } }));
  });

export const changePassword = ({ currentPassword, newPassword }) =>
  simulateRequest(() => {
    const user = requireUser();
    if (user.password !== currentPassword) throw mockError('Current password is incorrect.');
    db.users.update(user.id, { password: newPassword });
    return true;
  });
