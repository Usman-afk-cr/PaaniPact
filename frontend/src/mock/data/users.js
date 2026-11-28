import { daysFromToday } from '../mockUtils';

/**
 * MOCK DATA – user accounts for all three roles.
 *
 * ⚠ Prototype only: passwords are stored in plain text so the demo works offline.
 * Real authentication and password hashing will be done by the backend.
 *
 * Demo logins (also listed on the login page):
 *   Farmer  0300-1111111 / farmer123
 *   Owner   0300-2222222 / owner123
 *   Admin   0300-9999999 / admin123
 */

const defaultPreferences = {
  defaultMapRadiusKm: 15,
  shareApproximateLocation: false,
  notifications: { weather: true, irrigation: true, market: false, recommendations: true, requests: true },
};

const created = (days) => `${daysFromToday(-days)}T09:00:00.000Z`;

export const DEMO_ACCOUNTS = [
  { role: 'farmer', userId: 'user-farmer-1', phone: '0300-1111111', password: 'farmer123' },
  { role: 'owner', userId: 'user-owner-1', phone: '0300-2222222', password: 'owner123' },
  { role: 'admin', userId: 'user-admin-1', phone: '0300-9999999', password: 'admin123' },
];

export const usersSeed = [
  // ---------------- Administrator ----------------
  {
    id: 'user-admin-1',
    role: 'admin',
    name: 'Ahmed Raza',
    phone: '0300-9999999',
    email: 'admin@paanipact.demo',
    password: 'admin123',
    status: 'active',
    district: 'Faisalabad',
    tehsil: 'Faisalabad City',
    village: 'PaaniPact Office',
    createdAt: created(200),
    preferences: defaultPreferences,
  },

  // ---------------- Tube well owners ----------------
  {
    id: 'user-owner-1',
    role: 'owner',
    name: 'Muhammad Ali',
    phone: '0300-2222222',
    email: 'ali.tubewell@example.com',
    password: 'owner123',
    status: 'active',
    district: 'Faisalabad',
    tehsil: 'Faisalabad Saddar',
    village: 'Chak 207 RB',
    createdAt: created(170),
    preferences: defaultPreferences,
  },
  {
    id: 'user-owner-2',
    role: 'owner',
    name: 'Haji Bashir Ahmad',
    phone: '0301-2222333',
    email: '',
    password: 'owner123',
    status: 'active',
    district: 'Faisalabad',
    tehsil: 'Samundri',
    village: 'Chak 212 RB',
    createdAt: created(140),
    preferences: defaultPreferences,
  },
  {
    id: 'user-owner-3',
    role: 'owner',
    name: 'Rana Tariq',
    phone: '0302-2222444',
    email: '',
    password: 'owner123',
    status: 'active',
    district: 'Faisalabad',
    tehsil: 'Chak Jhumra',
    village: 'Chak 66 JB',
    createdAt: created(95),
    preferences: defaultPreferences,
  },
  {
    id: 'user-owner-4',
    role: 'owner',
    name: 'Sandhu Iqbal',
    phone: '0303-2222555',
    email: '',
    password: 'owner123',
    status: 'active',
    district: 'Faisalabad',
    tehsil: 'Faisalabad Saddar',
    village: 'Khurrianwala',
    createdAt: created(60),
    preferences: defaultPreferences,
  },
  {
    id: 'user-owner-5',
    role: 'owner',
    name: 'Malik Nawaz',
    phone: '0304-2222666',
    email: '',
    password: 'owner123',
    status: 'active',
    district: 'Faisalabad',
    tehsil: 'Jaranwala',
    village: 'Chak 240 RB',
    createdAt: created(25),
    preferences: defaultPreferences,
  },

  // ---------------- Farmers ----------------
  {
    id: 'user-farmer-1',
    role: 'farmer',
    name: 'Muhammad Aslam',
    phone: '0300-1111111',
    email: 'aslam.farmer@example.com',
    password: 'farmer123',
    status: 'active',
    district: 'Faisalabad',
    tehsil: 'Faisalabad Saddar',
    village: 'Chak 208 RB',
    farmLocation: { lat: 31.4262, lng: 73.0619, label: 'Chak 208 RB' },
    farmSizeAcres: 52,
    primaryCrops: ['Wheat', 'Rice', 'Cotton'],
    createdAt: created(150),
    preferences: defaultPreferences,
  },
  {
    id: 'user-farmer-2',
    role: 'farmer',
    name: 'Imran Ahmed',
    phone: '0301-1111222',
    email: '',
    password: 'farmer123',
    status: 'active',
    district: 'Faisalabad',
    tehsil: 'Faisalabad Saddar',
    village: 'Chak 209 RB',
    farmLocation: { lat: 31.4402, lng: 73.0871, label: 'Chak 209 RB' },
    farmSizeAcres: 25,
    primaryCrops: ['Wheat', 'Sugarcane'],
    createdAt: created(120),
    preferences: defaultPreferences,
  },
  {
    id: 'user-farmer-3',
    role: 'farmer',
    name: 'Shahid Iqbal',
    phone: '0302-1111333',
    email: '',
    password: 'farmer123',
    status: 'active',
    district: 'Faisalabad',
    tehsil: 'Samundri',
    village: 'Chak 213 RB',
    farmLocation: { lat: 31.3987, lng: 73.1191, label: 'Chak 213 RB' },
    farmSizeAcres: 12,
    primaryCrops: ['Potato', 'Onion'],
    createdAt: created(80),
    preferences: defaultPreferences,
  },
  {
    id: 'user-farmer-4',
    role: 'farmer',
    name: 'Nasreen Bibi',
    phone: '0303-1111444',
    email: '',
    password: 'farmer123',
    status: 'active',
    district: 'Faisalabad',
    tehsil: 'Jaranwala',
    village: 'Chak 238 RB',
    farmLocation: { lat: 31.3687, lng: 73.0691, label: 'Chak 238 RB' },
    farmSizeAcres: 8,
    primaryCrops: ['Maize', 'Wheat'],
    createdAt: created(40),
    preferences: defaultPreferences,
  },
  {
    id: 'user-farmer-5',
    role: 'farmer',
    name: 'Abdul Ghafoor',
    phone: '0304-1111555',
    email: '',
    password: 'farmer123',
    status: 'inactive',
    district: 'Faisalabad',
    tehsil: 'Chak Jhumra',
    village: 'Chak 201 RB',
    farmLocation: { lat: 31.4487, lng: 73.0191, label: 'Chak 201 RB' },
    farmSizeAcres: 40,
    primaryCrops: ['Cotton', 'Wheat'],
    createdAt: created(12),
    preferences: defaultPreferences,
  },
];
