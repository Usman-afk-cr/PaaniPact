import { hoursAgo } from './seedUtils';

/** MOCK DATA – notifications per user (more are created automatically by mock services). */
export const notificationsSeed = [
  { id: 'n-1', userId: 'user-owner-1', type: 'info', title: 'New booking request', message: 'Muhammad Aslam requested 6:00–8:00 AM tomorrow at Ali Tubewell – Chak 207.', link: '/owner/bookings', read: false, createdAt: hoursAgo(3) },
  { id: 'n-2', userId: 'user-owner-1', type: 'info', title: 'New booking request', message: 'Imran Ahmed requested 8:00–10:00 AM tomorrow at Ali Tubewell – Chak 207.', link: '/owner/bookings', read: false, createdAt: hoursAgo(5) },
  { id: 'n-3', userId: 'user-owner-1', type: 'warning', title: 'Sharing session awaiting approval', message: 'Shahid Iqbal created "Afternoon potato share" at Ali Tubewell – Chak 207.', link: '/owner/sharing', read: false, createdAt: hoursAgo(1) },
  { id: 'n-4', userId: 'user-farmer-1', type: 'success', title: 'Booking accepted', message: 'Ali Solar Tubewell – Chak 209 accepted booking BK-1004.', link: '/farmer/bookings', read: false, createdAt: hoursAgo(20) },
  { id: 'n-5', userId: 'user-farmer-1', type: 'info', title: 'FairCost report ready', message: 'Your share for "Chak 208 morning share" is Rs 2,609.', link: '/farmer/costs', read: true, createdAt: hoursAgo(24 * 6) },
];
