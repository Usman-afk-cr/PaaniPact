import { createCollection } from './mockDb';
import { usersSeed } from './data/users';
import { tubeWellsSeed } from './data/tubeWells';
import { requestsSeed } from './data/requests';
import { activitySeed } from './data/activity';
import { notificationsSeed } from './data/notifications';
import { cropsSeed } from './data/crops';

/**
 * The SHARED mock database. Every service reads and writes these same collections, so a
 * change made by one role (e.g. an owner accepting a request) is instantly visible to the
 * others (the farmer's tracking page, the admin's request table).
 *
 * The collection names double as data-change channels for useAsync({ refreshOn: [...] }).
 */
export const COLLECTIONS = {
  users: 'users',
  tubeWells: 'tube-wells',
  requests: 'requests',
  activity: 'activity',
  notifications: 'notifications',
  crops: 'crops',
};

export const usersDb = createCollection(COLLECTIONS.users, usersSeed);
export const tubeWellsDb = createCollection(COLLECTIONS.tubeWells, tubeWellsSeed);
export const requestsDb = createCollection(COLLECTIONS.requests, requestsSeed);
export const activityDb = createCollection(COLLECTIONS.activity, activitySeed);
export const notificationsDb = createCollection(COLLECTIONS.notifications, notificationsSeed);
export const cropsDb = createCollection(COLLECTIONS.crops, cropsSeed);
