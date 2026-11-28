import { createCollection } from './mockDb';
import { usersSeed } from './users';
import { tubewellsSeed } from './tubewells';
import { availabilitySeed } from './availability';
import { bookingsSeed } from './bookings';
import { sessionsSeed, allocationsSeed } from './sessions';
import { cropProfilesSeed } from './cropProfiles';
import { usageSeed, costReportsSeed } from './usage';
import { notificationsSeed } from './notifications';

/**
 * The shared mock "database" – one collection per entity. Every mock service reads and
 * writes these same collections, so all dashboards (farmer and owner, any tab) stay in sync.
 * The collection name is also the data-change channel used by useAsync({ refreshOn }).
 */
export const db = {
  users: createCollection('users', usersSeed),
  tubewells: createCollection('tubewells', tubewellsSeed),
  slots: createCollection('slots', availabilitySeed),
  bookings: createCollection('bookings', bookingsSeed),
  sessions: createCollection('sessions', sessionsSeed),
  allocations: createCollection('allocations', allocationsSeed),
  cropProfiles: createCollection('cropProfiles', cropProfilesSeed),
  aquacropRuns: createCollection('aquacropRuns', []),
  usage: createCollection('usage', usageSeed),
  costReports: createCollection('costReports', costReportsSeed),
  notifications: createCollection('notifications', notificationsSeed),
};
