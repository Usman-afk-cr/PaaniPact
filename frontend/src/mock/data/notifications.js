import { hoursAgo } from '../mockUtils';

/**
 * MOCK DATA – notifications per user. Texts are translation keys (notifications.*) with
 * values, so they appear in the user's language. New ones are created automatically when
 * requests change (see requestService.js).
 */
export const notificationsSeed = [
  // Farmer – Muhammad Aslam
  { id: 'n-1', userId: 'user-farmer-1', type: 'warning', titleKey: 'notifications.lowMoistureTitle', messageKey: 'notifications.lowMoistureMessage', values: { field: 'Field C – East', value: 19 }, link: '/irrigation', read: false, createdAt: hoursAgo(1) },
  { id: 'n-2', userId: 'user-farmer-1', type: 'info', titleKey: 'notifications.requestProposedTitle', messageKey: 'notifications.requestProposedMessage', values: { id: 'REQ-1005', tubeWell: 'Haji Bashir Tube Well' }, link: '/requests?id=REQ-1005', read: false, createdAt: hoursAgo(5) },
  { id: 'n-3', userId: 'user-farmer-1', type: 'success', titleKey: 'notifications.requestAcceptedTitle', messageKey: 'notifications.requestAcceptedMessage', values: { id: 'REQ-1006', tubeWell: 'Ali Solar Tube Well – Chak 209' }, link: '/requests?id=REQ-1006', read: false, createdAt: hoursAgo(20) },
  { id: 'n-4', userId: 'user-farmer-1', type: 'info', titleKey: 'notifications.fogTitle', messageKey: 'notifications.fogMessage', values: {}, link: '/weather', read: true, createdAt: hoursAgo(26) },

  // Owner – Muhammad Ali
  { id: 'n-5', userId: 'user-owner-1', type: 'info', titleKey: 'notifications.newRequestTitle', messageKey: 'notifications.newRequestMessage', values: { farmer: 'Imran Ahmed', tubeWell: 'Ali Tube Well – Chak 207' }, link: '/owner/requests', read: false, createdAt: hoursAgo(3) },
  { id: 'n-6', userId: 'user-owner-1', type: 'info', titleKey: 'notifications.newRequestTitle', messageKey: 'notifications.newRequestMessage', values: { farmer: 'Shahid Iqbal', tubeWell: 'Ali Tube Well – Chak 207' }, link: '/owner/requests', read: false, createdAt: hoursAgo(9) },

  // Admin
  { id: 'n-7', userId: 'user-admin-1', type: 'warning', titleKey: 'notifications.pendingVerificationTitle', messageKey: 'notifications.pendingVerificationMessage', values: { tubeWell: 'TW-007' }, link: '/admin/tube-well-management', read: false, createdAt: hoursAgo(24 * 9) },
];
