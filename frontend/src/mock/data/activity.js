import { hoursAgo } from '../mockUtils';

/**
 * MOCK DATA – activity log.
 *
 * Every important action is recorded with WHO did it. When an admin acts for an owner, the
 * admin stays the actor and the owner is recorded in `onBehalfOf` – the admin never silently
 * impersonates anyone. Messages are built from translation keys: activity.<action>.
 */
const actor = (id, name, role) => ({ id, name, role });
const ADMIN = actor('user-admin-1', 'Ahmed Raza', 'admin');
const ALI = actor('user-owner-1', 'Muhammad Ali', 'owner');

export const activitySeed = [
  { id: 'act-12', at: hoursAgo(3), actor: actor('user-farmer-2', 'Imran Ahmed', 'farmer'), action: 'request_created', target: { type: 'request', id: 'REQ-1008', name: 'TW-001' } },
  { id: 'act-11', at: hoursAgo(5), actor: actor('user-owner-2', 'Haji Bashir Ahmad', 'owner'), action: 'request_proposed', target: { type: 'request', id: 'REQ-1005', name: 'TW-003' } },
  { id: 'act-10', at: hoursAgo(9), actor: actor('user-farmer-3', 'Shahid Iqbal', 'farmer'), action: 'request_created', target: { type: 'request', id: 'REQ-1007', name: 'TW-001' } },
  { id: 'act-09', at: hoursAgo(20), actor: ALI, action: 'request_accepted', target: { type: 'request', id: 'REQ-1006', name: 'TW-002' } },
  { id: 'act-08', at: hoursAgo(26), actor: ADMIN, action: 'tubewell_availability', target: { type: 'tubewell', id: 'TW-006', name: 'TW-006' }, onBehalfOf: { id: 'user-owner-5', name: 'Malik Nawaz' } },
  { id: 'act-07', at: hoursAgo(24 * 9), actor: ADMIN, action: 'tubewell_registered', target: { type: 'tubewell', id: 'TW-007', name: 'TW-007' }, onBehalfOf: { id: null, name: 'Ghulam Gondal' } },
  { id: 'act-06', at: hoursAgo(24 * 9), actor: ADMIN, action: 'request_completed', target: { type: 'request', id: 'REQ-1001', name: 'TW-001' }, onBehalfOf: { id: 'user-owner-1', name: 'Muhammad Ali' } },
  { id: 'act-05', at: hoursAgo(24 * 12), actor: actor('user-farmer-5', 'Abdul Ghafoor', 'farmer'), action: 'user_registered', target: { type: 'user', id: 'user-farmer-5', name: 'Abdul Ghafoor' } },
  { id: 'act-04', at: hoursAgo(24 * 11), actor: ADMIN, action: 'user_deactivated', target: { type: 'user', id: 'user-farmer-5', name: 'Abdul Ghafoor' } },
  { id: 'act-03', at: hoursAgo(24 * 24), actor: actor('user-owner-5', 'Malik Nawaz', 'owner'), action: 'tubewell_registered', target: { type: 'tubewell', id: 'TW-006', name: 'TW-006' } },
  { id: 'act-02', at: hoursAgo(24 * 30), actor: ADMIN, action: 'tubewell_deactivated', target: { type: 'tubewell', id: 'TW-008', name: 'TW-008' }, onBehalfOf: { id: 'user-owner-2', name: 'Haji Bashir Ahmad' } },
  { id: 'act-01', at: hoursAgo(24 * 40), actor: actor('user-farmer-4', 'Nasreen Bibi', 'farmer'), action: 'user_registered', target: { type: 'user', id: 'user-farmer-4', name: 'Nasreen Bibi' } },
];
