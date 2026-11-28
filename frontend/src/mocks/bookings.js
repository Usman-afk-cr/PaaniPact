import { at, daysFromToday, hoursAgo } from './seedUtils';
import { slotId } from './availability';

/**
 * MOCK DATA – booking requests (farmer → owner).
 * status: Pending | Accepted | Rejected | Cancelled | Completed
 *
 * Demo hook: BK-1001 and BK-1003 request the SAME slot. When the owner accepts one, the other
 * is rejected automatically – a confirmed slot is never assigned to two farmers.
 */

const F = {
  aslam: { farmerId: 'user-farmer-1', farmerName: 'Muhammad Aslam', farmerPhone: '0300-1111111', farmLocation: { lat: 31.4262, lng: 73.0619, label: 'Chak 208 RB' } },
  imran: { farmerId: 'user-farmer-2', farmerName: 'Imran Ahmed', farmerPhone: '0301-1111222', farmLocation: { lat: 31.4402, lng: 73.0871, label: 'Chak 209 RB' } },
  shahid: { farmerId: 'user-farmer-3', farmerName: 'Shahid Iqbal', farmerPhone: '0302-1111333', farmLocation: { lat: 31.3987, lng: 73.1191, label: 'Chak 213 RB' } },
  nasreen: { farmerId: 'user-farmer-4', farmerName: 'Nasreen Bibi', farmerPhone: '0303-1111444', farmLocation: { lat: 31.3687, lng: 73.0691, label: 'Chak 238 RB' } },
};
const W = {
  'TW-001': { tubewellName: 'Ali Tubewell – Chak 207', ownerId: 'user-owner-1', ownerName: 'Muhammad Ali', pricePerHour: 1200 },
  'TW-002': { tubewellName: 'Ali Solar Tubewell – Chak 209', ownerId: 'user-owner-1', ownerName: 'Muhammad Ali', pricePerHour: 1000 },
  'TW-003': { tubewellName: 'Haji Bashir Tubewell', ownerId: 'user-owner-2', ownerName: 'Haji Bashir Ahmad', pricePerHour: 1100 },
  'TW-005': { tubewellName: 'Sandhu Solar Tubewell', ownerId: 'user-owner-4', ownerName: 'Sandhu Iqbal', pricePerHour: 950 },
};
const by = (f) => ({ id: f.farmerId, name: f.farmerName, role: 'farmer' });
const OWNER = (tw) => ({ id: W[tw].ownerId, name: W[tw].ownerName, role: 'owner' });

function booking(id, farmer, tubewellId, day, startTime, endTime, extra) {
  const date = daysFromToday(day);
  const hours = Number(endTime.slice(0, 2)) - Number(startTime.slice(0, 2));
  return {
    id,
    ...farmer,
    tubewellId,
    ...W[tubewellId],
    slotIds: Array.from({ length: hours / 2 }, (_, i) => slotId(tubewellId, date, `${String(Number(startTime.slice(0, 2)) + i * 2).padStart(2, '0')}:00`)),
    date,
    startTime,
    endTime,
    hours,
    estimatedCost: hours * W[tubewellId].pricePerHour,
    cropProfileId: null,
    cropLabel: '',
    areaAcres: 3,
    message: '',
    ownerNote: '',
    distanceKm: null,
    ...extra,
  };
}

export const bookingsSeed = [
  booking('BK-1001', F.aslam, 'TW-001', 1, '06:00', '08:00', {
    status: 'Pending',
    cropProfileId: 'CP-1',
    cropLabel: 'Wheat – Field A',
    areaAcres: 4,
    distanceKm: 2.1,
    message: 'First irrigation for wheat. My watercourse joins yours at the mogha.',
    createdAt: hoursAgo(3),
    history: [{ status: 'Pending', at: hoursAgo(3), by: by(F.aslam), note: '' }],
  }),
  booking('BK-1002', F.imran, 'TW-001', 1, '08:00', '10:00', {
    status: 'Pending',
    areaAcres: 5,
    distanceKm: 3.0,
    message: 'Sugarcane field near the canal.',
    createdAt: hoursAgo(5),
    history: [{ status: 'Pending', at: hoursAgo(5), by: by(F.imran), note: '' }],
  }),
  booking('BK-1003', F.shahid, 'TW-001', 1, '06:00', '08:00', {
    status: 'Pending',
    areaAcres: 2,
    distanceKm: 7.6,
    message: 'Potatoes need light irrigation.',
    createdAt: hoursAgo(8),
    history: [{ status: 'Pending', at: hoursAgo(8), by: by(F.shahid), note: '' }],
  }),
  booking('BK-1004', F.aslam, 'TW-002', 3, '09:00', '11:00', {
    status: 'Accepted',
    cropProfileId: 'CP-4',
    cropLabel: 'Sugarcane – Field E',
    areaAcres: 3,
    distanceKm: 2.8,
    ownerNote: 'Confirmed. Please be at the outlet 10 minutes early.',
    createdAt: hoursAgo(30),
    history: [
      { status: 'Pending', at: hoursAgo(30), by: by(F.aslam), note: '' },
      { status: 'Accepted', at: hoursAgo(20), by: OWNER('TW-002'), note: 'Confirmed. Please be at the outlet 10 minutes early.' },
    ],
  }),
  booking('BK-1005', F.nasreen, 'TW-001', -3, '10:00', '12:00', {
    status: 'Completed',
    areaAcres: 2,
    distanceKm: 6.9,
    message: 'Fodder crop.',
    createdAt: at(-5, '08:00'),
    history: [
      { status: 'Pending', at: at(-5, '08:00'), by: by(F.nasreen), note: '' },
      { status: 'Accepted', at: at(-5, '12:00'), by: OWNER('TW-001'), note: '' },
      { status: 'Completed', at: at(-3, '12:10'), by: OWNER('TW-001'), note: 'Water supplied as planned.' },
    ],
  }),
  booking('BK-1006', F.aslam, 'TW-003', -5, '06:00', '08:00', {
    status: 'Completed',
    cropProfileId: 'CP-2',
    cropLabel: 'Cotton – Field C',
    areaAcres: 3,
    distanceKm: 6.2,
    createdAt: at(-7, '18:00'),
    history: [
      { status: 'Pending', at: at(-7, '18:00'), by: by(F.aslam), note: '' },
      { status: 'Accepted', at: at(-7, '20:00'), by: OWNER('TW-003'), note: '' },
      { status: 'Completed', at: at(-5, '08:05'), by: OWNER('TW-003'), note: '' },
    ],
  }),
  booking('BK-1007', F.imran, 'TW-005', -2, '13:00', '15:00', {
    status: 'Rejected',
    areaAcres: 6,
    distanceKm: 4.4,
    ownerNote: 'Sorry, the solar pump is reserved that afternoon.',
    createdAt: at(-4, '09:00'),
    history: [
      { status: 'Pending', at: at(-4, '09:00'), by: by(F.imran), note: '' },
      { status: 'Rejected', at: at(-4, '15:00'), by: OWNER('TW-005'), note: 'Sorry, the solar pump is reserved that afternoon.' },
    ],
  }),
];
