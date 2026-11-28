import { daysFromToday, hoursAgo } from '../mockUtils';

/** MOCK DATA – irrigation zones, water usage and schedules. */

export const irrigationStatusSeed = {
  systemStatus: 'Running',
  activeField: 'Field A – North',
  waterSource: 'Own tube well (Electric)',
  todayUsageLiters: 18400,
  weeklyTargetLiters: 140000,
  lastUpdated: hoursAgo(0.2),
};

export const irrigationZonesSeed = [
  { id: 'zone-1', field: 'Field A – North', crop: 'Wheat', moisture: 31, targetMin: 25, targetMax: 40, method: 'Flood', lastIrrigated: daysFromToday(-6) },
  { id: 'zone-2', field: 'Field B – Canal Side', crop: 'Rice', moisture: 44, targetMin: 35, targetMax: 55, method: 'Flood', lastIrrigated: daysFromToday(-10) },
  { id: 'zone-3', field: 'Field C – East', crop: 'Cotton', moisture: 19, targetMin: 22, targetMax: 35, method: 'Furrow', lastIrrigated: daysFromToday(-14) },
  { id: 'zone-4', field: 'Field D – Tube Well Block', crop: 'Maize', moisture: 28, targetMin: 25, targetMax: 38, method: 'Furrow', lastIrrigated: daysFromToday(-5) },
  { id: 'zone-5', field: 'Field F – Ridge Plot', crop: 'Potato', moisture: 36, targetMin: 30, targetMax: 45, method: 'Drip', lastIrrigated: daysFromToday(-2) },
];

const usagePattern = [21000, 16500, 0, 24500, 19800, 12000, 18400];
const targetPattern = [20000, 20000, 20000, 20000, 20000, 20000, 20000];

export const waterUsageSeed = usagePattern.map((liters, i) => ({
  date: daysFromToday(i - usagePattern.length + 1),
  liters,
  target: targetPattern[i],
}));

export const irrigationSchedulesSeed = [
  {
    id: 'sched-1',
    field: 'Field C – East',
    crop: 'Cotton',
    date: daysFromToday(0),
    startTime: '16:00',
    durationMinutes: 120,
    method: 'Furrow',
    waterSource: 'Canal',
    status: 'Scheduled',
    notes: 'Moisture below target – priority.',
  },
  {
    id: 'sched-2',
    field: 'Field A – North',
    crop: 'Wheat',
    date: daysFromToday(1),
    startTime: '06:30',
    durationMinutes: 150,
    method: 'Flood',
    waterSource: 'Own tube well',
    status: 'Scheduled',
    notes: '',
  },
  {
    id: 'sched-3',
    field: 'Field F – Ridge Plot',
    crop: 'Potato',
    date: daysFromToday(2),
    startTime: '07:00',
    durationMinutes: 60,
    method: 'Drip',
    waterSource: 'Own tube well',
    status: 'Scheduled',
    notes: 'Light irrigation – avoid waterlogging (blight risk).',
  },
  {
    id: 'sched-4',
    field: 'Field D – Tube Well Block',
    crop: 'Maize',
    date: daysFromToday(-1),
    startTime: '17:00',
    durationMinutes: 90,
    method: 'Furrow',
    waterSource: 'Rented tube well',
    status: 'Completed',
    notes: '',
  },
  {
    id: 'sched-5',
    field: 'Field B – Canal Side',
    crop: 'Rice',
    date: daysFromToday(-3),
    startTime: '05:30',
    durationMinutes: 120,
    method: 'Flood',
    waterSource: 'Canal',
    status: 'Skipped',
    notes: 'Skipped – crop near harvest.',
  },
];
