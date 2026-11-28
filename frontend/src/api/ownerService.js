import { createUserAdminService } from './userAdminService';

/**
 * Tube well owner management (admin only): list, view, edit, activate/deactivate owners.
 * Endpoints: /admin/owners – see userAdminService.js.
 * An owner's tube wells come from tubeWellService.listAll() filtered by ownerId.
 */
export const ownerService = createUserAdminService('owner', 'owners');
