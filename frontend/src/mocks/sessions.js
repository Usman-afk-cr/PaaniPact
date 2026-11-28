import { at, daysFromToday } from './seedUtils';
import { slotId } from './availability';

/**
 * MOCK DATA – water-sharing sessions: several farmers share one tubewell window.
 *
 * status: Pending approval → Open → Allocated (FairTurn run) → Completed (usage recorded)
 *         (or Declined / Cancelled)
 */

const participant = (n, name, phone, requestedHours, cropProfileId, cropType, growthStage, areaAcres, joinedAt) => ({
  farmerId: `user-farmer-${n}`,
  name,
  phone,
  requestedHours,
  cropProfileId,
  cropType,
  growthStage,
  areaAcres,
  joinedAt,
});

const slots = (tw, day, starts) => starts.map((s) => slotId(tw, daysFromToday(day), s));

export const sessionsSeed = [
  {
    id: 'WS-101',
    tubewellId: 'TW-001',
    tubewellName: 'Ali Tubewell – Chak 207',
    ownerId: 'user-owner-1',
    ownerName: 'Muhammad Ali',
    createdBy: { id: 'user-farmer-1', name: 'Muhammad Aslam', role: 'farmer' },
    title: 'Chak 208 morning share',
    date: daysFromToday(-6),
    startTime: '06:00',
    endTime: '12:00',
    slotIds: slots('TW-001', -6, ['06:00', '08:00', '10:00']),
    totalHours: 6,
    pricePerHour: 1200,
    maxParticipants: 4,
    status: 'Completed',
    participants: [
      participant(1, 'Muhammad Aslam', '0300-1111111', 2, 'CP-1', 'Wheat', 'Initial', 4, at(-9, '10:00')),
      participant(2, 'Imran Ahmed', '0301-1111222', 2.5, 'CP-5', 'Sugarcane', 'Mid-season', 5, at(-9, '12:00')),
      participant(3, 'Shahid Iqbal', '0302-1111333', 1.5, 'CP-7', 'Potato', 'Development', 2, at(-8, '09:00')),
    ],
    allocationId: 'ALC-101',
    costComponents: [
      { label: 'Electricity (meter reading)', amount: 6900 },
      { label: 'Watercourse cleaning', amount: 600 },
    ],
    costReportId: 'FC-101',
    notes: 'Shared watercourse via Chak 208 mogha.',
    createdAt: at(-9, '10:00'),
  },
  {
    id: 'WS-102',
    tubewellId: 'TW-002',
    tubewellName: 'Ali Solar Tubewell – Chak 209',
    ownerId: 'user-owner-1',
    ownerName: 'Muhammad Ali',
    createdBy: { id: 'user-farmer-2', name: 'Imran Ahmed', role: 'farmer' },
    title: 'Chak 209 solar share',
    date: daysFromToday(2),
    startTime: '07:00',
    endTime: '11:00',
    slotIds: slots('TW-002', 2, ['07:00', '09:00']),
    totalHours: 4,
    pricePerHour: 1000,
    maxParticipants: 4,
    status: 'Open',
    participants: [
      participant(2, 'Imran Ahmed', '0301-1111222', 2, 'CP-6', 'Wheat', 'Initial', 4, at(-1, '09:00')),
      participant(4, 'Nasreen Bibi', '0303-1111444', 1, 'CP-8', 'Fodder', 'Development', 2, at(-1, '15:00')),
    ],
    allocationId: null,
    costComponents: [],
    costReportId: null,
    notes: 'Join if your field is on the Chak 209 watercourse.',
    createdAt: at(-1, '09:00'),
  },
  {
    id: 'WS-103',
    tubewellId: 'TW-001',
    tubewellName: 'Ali Tubewell – Chak 207',
    ownerId: 'user-owner-1',
    ownerName: 'Muhammad Ali',
    createdBy: { id: 'user-farmer-3', name: 'Shahid Iqbal', role: 'farmer' },
    title: 'Afternoon potato share',
    date: daysFromToday(4),
    startTime: '14:00',
    endTime: '18:00',
    slotIds: slots('TW-001', 4, ['14:00', '16:00']),
    totalHours: 4,
    pricePerHour: 1200,
    maxParticipants: 3,
    status: 'Pending approval',
    participants: [participant(3, 'Shahid Iqbal', '0302-1111333', 2, 'CP-7', 'Potato', 'Development', 3, at(0, '08:00'))],
    allocationId: null,
    costComponents: [],
    costReportId: null,
    notes: '',
    createdAt: at(0, '08:00'),
  },
];

/** MOCK DATA – FairTurn allocation for the completed session (DEMO ALLOCATION). */
export const allocationsSeed = [
  {
    id: 'ALC-101',
    sessionId: 'WS-101',
    generatedAt: at(-7, '18:00'),
    generatedBy: { id: 'user-owner-1', name: 'Muhammad Ali', role: 'owner' },
    isDemo: true,
    method: 'Demo priority heuristic (frontend simulation)',
    totalAvailableHours: 6,
    totalRequestedHours: 6,
    entries: [
      { farmerId: 'user-farmer-3', name: 'Shahid Iqbal', order: 1, requestedHours: 1.5, allocatedHours: 1.5, startTime: '06:00', endTime: '07:30', priorityScore: 0.86, reasons: ['Potato in development stage is sensitive to water stress'] },
      { farmerId: 'user-farmer-1', name: 'Muhammad Aslam', order: 2, requestedHours: 2, allocatedHours: 2, startTime: '07:30', endTime: '09:30', priorityScore: 0.74, reasons: ['Wheat crown-root stage'] },
      { farmerId: 'user-farmer-2', name: 'Imran Ahmed', order: 3, requestedHours: 2.5, allocatedHours: 2.5, startTime: '09:30', endTime: '12:00', priorityScore: 0.66, reasons: ['Sugarcane mid-season, larger area'] },
    ],
    notes: ['All requests fit in the 6-hour window, so everyone received the full requested time.'],
  },
];
