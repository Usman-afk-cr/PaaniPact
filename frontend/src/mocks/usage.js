import { at, daysFromToday } from './seedUtils';

/**
 * MOCK DATA – recorded water usage (hours actually used).
 * source: booking | session · confirmed: owner-recorded (true) or farmer-reported (false)
 * litres = hours × flow (cusec) × 101,940
 */
const L = (hours, cusec) => Math.round(hours * cusec * 101940);
const OWNER1 = { id: 'user-owner-1', name: 'Muhammad Ali', role: 'owner' };

export const usageSeed = [
  { id: 'WU-001', source: 'session', refId: 'WS-101', tubewellId: 'TW-001', tubewellName: 'Ali Tubewell – Chak 207', ownerId: 'user-owner-1', farmerId: 'user-farmer-3', farmerName: 'Shahid Iqbal', date: daysFromToday(-6), hours: 1.5, litres: L(1.5, 1.5), confirmed: true, recordedBy: OWNER1, note: '', createdAt: at(-6, '12:30') },
  { id: 'WU-002', source: 'session', refId: 'WS-101', tubewellId: 'TW-001', tubewellName: 'Ali Tubewell – Chak 207', ownerId: 'user-owner-1', farmerId: 'user-farmer-1', farmerName: 'Muhammad Aslam', date: daysFromToday(-6), hours: 2, litres: L(2, 1.5), confirmed: true, recordedBy: OWNER1, note: '', createdAt: at(-6, '12:31') },
  { id: 'WU-003', source: 'session', refId: 'WS-101', tubewellId: 'TW-001', tubewellName: 'Ali Tubewell – Chak 207', ownerId: 'user-owner-1', farmerId: 'user-farmer-2', farmerName: 'Imran Ahmed', date: daysFromToday(-6), hours: 2.25, litres: L(2.25, 1.5), confirmed: true, recordedBy: OWNER1, note: 'Stopped 15 minutes early.', createdAt: at(-6, '12:32') },
  { id: 'WU-004', source: 'booking', refId: 'BK-1005', tubewellId: 'TW-001', tubewellName: 'Ali Tubewell – Chak 207', ownerId: 'user-owner-1', farmerId: 'user-farmer-4', farmerName: 'Nasreen Bibi', date: daysFromToday(-3), hours: 2, litres: L(2, 1.5), confirmed: true, recordedBy: OWNER1, note: '', createdAt: at(-3, '12:10') },
  { id: 'WU-005', source: 'booking', refId: 'BK-1006', tubewellId: 'TW-003', tubewellName: 'Haji Bashir Tubewell', ownerId: 'user-owner-2', farmerId: 'user-farmer-1', farmerName: 'Muhammad Aslam', date: daysFromToday(-5), hours: 2, litres: L(2, 1.0), confirmed: true, recordedBy: { id: 'user-owner-2', name: 'Haji Bashir Ahmad', role: 'owner' }, note: '', createdAt: at(-5, '08:05') },
  { id: 'WU-006', source: 'booking', refId: 'BK-1006', tubewellId: 'TW-003', tubewellName: 'Haji Bashir Tubewell', ownerId: 'user-owner-2', farmerId: 'user-farmer-1', farmerName: 'Muhammad Aslam', date: daysFromToday(-12), hours: 1.5, litres: L(1.5, 1.0), confirmed: false, recordedBy: { id: 'user-farmer-1', name: 'Muhammad Aslam', role: 'farmer' }, note: 'Self-reported from earlier turn.', createdAt: at(-12, '09:00') },
];

/** MOCK DATA – FairCost report for the completed session (DEMO DATA). */
export const costReportsSeed = [
  {
    id: 'FC-101',
    sessionId: 'WS-101',
    tubewellId: 'TW-001',
    tubewellName: 'Ali Tubewell – Chak 207',
    ownerId: 'user-owner-1',
    sessionTitle: 'Chak 208 morning share',
    date: daysFromToday(-6),
    generatedAt: at(-6, '13:00'),
    isDemo: true,
    components: [
      { label: 'Electricity (meter reading)', amount: 6900 },
      { label: 'Watercourse cleaning', amount: 600 },
    ],
    totalCost: 7500,
    totalHours: 5.75,
    costPerHour: 1304.35,
    lines: [
      { farmerId: 'user-farmer-1', name: 'Muhammad Aslam', hours: 2, sharePct: 34.78, amount: 2608.7 },
      { farmerId: 'user-farmer-2', name: 'Imran Ahmed', hours: 2.25, sharePct: 39.13, amount: 2934.78 },
      { farmerId: 'user-farmer-3', name: 'Shahid Iqbal', hours: 1.5, sharePct: 26.09, amount: 1956.52 },
    ],
    formula: "Farmer's share = (their hours ÷ total hours) × total cost",
  },
];
