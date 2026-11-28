import { daysFromToday } from './seedUtils';

/**
 * MOCK DATA – user accounts (farmers and tubewell owners).
 *
 * ⚠ Mock mode only: passwords are plain text so the demo works offline. They are never sent
 * to the real API, and demo logins are hidden when VITE_USE_MOCK_DATA=false.
 *
 *   Farmer  0300-1111111 / farmer123
 *   Owner   0300-2222222 / owner123
 */

export const DEMO_ACCOUNTS = [
  { role: 'farmer', userId: 'user-farmer-1', phone: '0300-1111111', password: 'farmer123' },
  { role: 'owner', userId: 'user-owner-1', phone: '0300-2222222', password: 'owner123' },
];

const prefs = { defaultRadiusKm: 15, notifyBookings: true, notifySharing: true, notifyWeather: true };
const created = (days) => `${daysFromToday(-days)}T09:00:00.000Z`;

const farmer = (n, name, phone, village, tehsil, lat, lng, farmSizeAcres, days) => ({
  id: `user-farmer-${n}`,
  role: 'farmer',
  name,
  phone,
  email: '',
  password: 'farmer123',
  status: 'active',
  district: 'Faisalabad',
  tehsil,
  village,
  farmLocation: { lat, lng, label: village },
  farmSizeAcres,
  createdAt: created(days),
  preferences: prefs,
});

const owner = (n, name, phone, village, tehsil, days) => ({
  id: `user-owner-${n}`,
  role: 'owner',
  name,
  phone,
  email: '',
  password: 'owner123',
  status: 'active',
  district: 'Faisalabad',
  tehsil,
  village,
  createdAt: created(days),
  preferences: prefs,
});

export const usersSeed = [
  { ...farmer(1, 'Muhammad Aslam', '0300-1111111', 'Chak 208 RB', 'Faisalabad Saddar', 31.4262, 73.0619, 52, 150), email: 'aslam.farmer@example.com' },
  farmer(2, 'Imran Ahmed', '0301-1111222', 'Chak 209 RB', 'Faisalabad Saddar', 31.4402, 73.0871, 25, 120),
  farmer(3, 'Shahid Iqbal', '0302-1111333', 'Chak 213 RB', 'Samundri', 31.3987, 73.1191, 12, 80),
  farmer(4, 'Nasreen Bibi', '0303-1111444', 'Chak 238 RB', 'Jaranwala', 31.3687, 73.0691, 8, 40),
  { ...owner(1, 'Muhammad Ali', '0300-2222222', 'Chak 207 RB', 'Faisalabad Saddar', 170), email: 'ali.tubewell@example.com' },
  owner(2, 'Haji Bashir Ahmad', '0301-2222333', 'Chak 212 RB', 'Samundri', 140),
  owner(3, 'Rana Tariq', '0302-2222444', 'Chak 66 JB', 'Chak Jhumra', 95),
  owner(4, 'Sandhu Iqbal', '0303-2222555', 'Khurrianwala', 'Faisalabad Saddar', 60),
  owner(5, 'Malik Nawaz', '0304-2222666', 'Chak 240 RB', 'Jaranwala', 25),
];
