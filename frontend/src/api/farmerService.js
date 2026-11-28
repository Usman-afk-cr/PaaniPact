import { createUserAdminService } from './userAdminService';

/**
 * Farmer management (admin only): list, view, edit, activate/deactivate farmers.
 * Endpoints: /admin/farmers – see userAdminService.js.
 * A farmer's requests come from requestService.listAll() filtered by farmerId.
 */
export const farmerService = createUserAdminService('farmer', 'farmers');
