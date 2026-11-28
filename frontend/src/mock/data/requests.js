import { daysFromToday, hoursAgo } from '../mockUtils';

/**
 * MOCK DATA – tube well access requests from farmers.
 *
 * status: Pending | Accepted | Rejected | Alternative Proposed | Cancelled | Completed
 * history: every status change, with who did it (and on whose behalf, for admin actions).
 */

const farmer = (id, name, phone, farmLocation) => ({ farmerId: id, farmerName: name, farmerPhone: phone, farmLocation });
const tw = (id, name, ownerId, ownerName) => ({ tubeWellId: id, tubeWellName: name, ownerId, ownerName });
const actor = (id, name, role) => ({ id, name, role });

const ASLAM = farmer('user-farmer-1', 'Muhammad Aslam', '0300-1111111', { lat: 31.4262, lng: 73.0619, label: 'Chak 208 RB' });
const IMRAN = farmer('user-farmer-2', 'Imran Ahmed', '0301-1111222', { lat: 31.4402, lng: 73.0871, label: 'Chak 209 RB' });
const SHAHID = farmer('user-farmer-3', 'Shahid Iqbal', '0302-1111333', { lat: 31.3987, lng: 73.1191, label: 'Chak 213 RB' });
const NASREEN = farmer('user-farmer-4', 'Nasreen Bibi', '0303-1111444', { lat: 31.3687, lng: 73.0691, label: 'Chak 238 RB' });

const TW1 = tw('TW-001', 'Ali Tube Well – Chak 207', 'user-owner-1', 'Muhammad Ali');
const TW2 = tw('TW-002', 'Ali Solar Tube Well – Chak 209', 'user-owner-1', 'Muhammad Ali');
const TW3 = tw('TW-003', 'Haji Bashir Tube Well', 'user-owner-2', 'Haji Bashir Ahmad');
const TW5 = tw('TW-005', 'Sandhu Solar Tube Well', 'user-owner-4', 'Sandhu Iqbal');

const ALI = actor('user-owner-1', 'Muhammad Ali', 'owner');
const BASHIR = actor('user-owner-2', 'Haji Bashir Ahmad', 'owner');
const SANDHU = actor('user-owner-4', 'Sandhu Iqbal', 'owner');
const ADMIN = actor('user-admin-1', 'Ahmed Raza', 'admin');
const asActor = (f) => actor(f.farmerId, f.farmerName, 'farmer');

export const requestsSeed = [
  {
    id: 'REQ-1008',
    ...IMRAN,
    ...TW1,
    distanceKm: 3.0,
    requestedDate: daysFromToday(1),
    requestedTime: '06:00',
    durationHours: 3,
    waterRequirementAcres: 5,
    message: 'Wheat first irrigation. My watercourse joins yours at the mogha.',
    status: 'Pending',
    ownerResponse: null,
    createdAt: hoursAgo(3),
    history: [{ status: 'Pending', at: hoursAgo(3), by: asActor(IMRAN), note: '' }],
  },
  {
    id: 'REQ-1007',
    ...SHAHID,
    ...TW1,
    distanceKm: 7.6,
    requestedDate: daysFromToday(2),
    requestedTime: '16:00',
    durationHours: 2,
    waterRequirementAcres: 3,
    message: 'Potato field needs light irrigation.',
    status: 'Pending',
    ownerResponse: null,
    createdAt: hoursAgo(9),
    history: [{ status: 'Pending', at: hoursAgo(9), by: asActor(SHAHID), note: '' }],
  },
  {
    id: 'REQ-1006',
    ...ASLAM,
    ...TW2,
    distanceKm: 2.8,
    requestedDate: daysFromToday(3),
    requestedTime: '10:00',
    durationHours: 2,
    waterRequirementAcres: 4,
    message: 'For Field D maize.',
    status: 'Accepted',
    ownerResponse: { message: 'Accepted. Please be at the outlet 10 minutes early.', respondedAt: hoursAgo(20) },
    createdAt: hoursAgo(30),
    history: [
      { status: 'Pending', at: hoursAgo(30), by: asActor(ASLAM), note: '' },
      { status: 'Accepted', at: hoursAgo(20), by: ALI, note: 'Please be at the outlet 10 minutes early.' },
    ],
  },
  {
    id: 'REQ-1005',
    ...ASLAM,
    ...TW3,
    distanceKm: 6.2,
    requestedDate: daysFromToday(1),
    requestedTime: '18:00',
    durationHours: 2,
    waterRequirementAcres: 3,
    message: 'Cotton field is dry, need water urgently.',
    status: 'Alternative Proposed',
    ownerResponse: {
      message: 'Evening is booked. Can you come early morning the day after?',
      proposedDate: daysFromToday(2),
      proposedTime: '06:00',
      respondedAt: hoursAgo(5),
    },
    createdAt: hoursAgo(12),
    history: [
      { status: 'Pending', at: hoursAgo(12), by: asActor(ASLAM), note: '' },
      { status: 'Alternative Proposed', at: hoursAgo(5), by: BASHIR, note: 'Evening is booked. Can you come early morning the day after?' },
    ],
  },
  {
    id: 'REQ-1004',
    ...NASREEN,
    ...TW1,
    distanceKm: 6.9,
    requestedDate: daysFromToday(-5),
    requestedTime: '07:00',
    durationHours: 2,
    waterRequirementAcres: 2,
    message: 'Fodder crop.',
    status: 'Completed',
    ownerResponse: { message: 'Done. Thank you.', respondedAt: hoursAgo(24 * 5) },
    createdAt: hoursAgo(24 * 7),
    history: [
      { status: 'Pending', at: hoursAgo(24 * 7), by: asActor(NASREEN), note: '' },
      { status: 'Accepted', at: hoursAgo(24 * 6.5), by: ALI, note: '' },
      { status: 'Completed', at: hoursAgo(24 * 5), by: ALI, note: 'Done. Thank you.' },
    ],
  },
  {
    id: 'REQ-1003',
    ...IMRAN,
    ...TW5,
    distanceKm: 4.4,
    requestedDate: daysFromToday(-2),
    requestedTime: '15:00',
    durationHours: 4,
    waterRequirementAcres: 8,
    message: 'Sugarcane.',
    status: 'Rejected',
    ownerResponse: { message: 'Sorry, the well closes at 5 PM. Four hours is not possible.', respondedAt: hoursAgo(24 * 3) },
    createdAt: hoursAgo(24 * 4),
    history: [
      { status: 'Pending', at: hoursAgo(24 * 4), by: asActor(IMRAN), note: '' },
      { status: 'Rejected', at: hoursAgo(24 * 3), by: SANDHU, note: 'Sorry, the well closes at 5 PM. Four hours is not possible.' },
    ],
  },
  {
    id: 'REQ-1002',
    ...SHAHID,
    ...TW2,
    distanceKm: 7.2,
    requestedDate: daysFromToday(-3),
    requestedTime: '11:00',
    durationHours: 2,
    waterRequirementAcres: 2,
    message: '',
    status: 'Cancelled',
    ownerResponse: null,
    createdAt: hoursAgo(24 * 6),
    history: [
      { status: 'Pending', at: hoursAgo(24 * 6), by: asActor(SHAHID), note: '' },
      { status: 'Cancelled', at: hoursAgo(24 * 5), by: asActor(SHAHID), note: 'Rain came, no longer needed.' },
    ],
  },
  {
    id: 'REQ-1001',
    ...ASLAM,
    ...TW1,
    distanceKm: 2.1,
    requestedDate: daysFromToday(-10),
    requestedTime: '06:00',
    durationHours: 3,
    waterRequirementAcres: 6,
    message: 'Wheat rauni (pre-sowing irrigation).',
    status: 'Completed',
    ownerResponse: { message: 'Completed by admin on behalf of owner.', respondedAt: hoursAgo(24 * 9) },
    createdAt: hoursAgo(24 * 12),
    history: [
      { status: 'Pending', at: hoursAgo(24 * 12), by: asActor(ASLAM), note: '' },
      { status: 'Accepted', at: hoursAgo(24 * 11), by: ALI, note: '' },
      { status: 'Completed', at: hoursAgo(24 * 9), by: ADMIN, onBehalfOf: { id: 'user-owner-1', name: 'Muhammad Ali' }, note: 'Owner confirmed by phone.' },
    ],
  },
];
