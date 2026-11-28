/**
 * Role-based permissions in one place. UI code asks `can(user, 'permission')` instead of
 * checking role names everywhere, so changing who may do what is a one-line edit.
 *
 * ⚠ These checks only hide/show UI. The real protection must happen on the backend
 * (the mock services already enforce the same rules to mimic that).
 */
export const PERMISSIONS = {
  'farm.manage': ['farmer'], // crops, irrigation, soil …
  'requests.create': ['farmer'],
  'requests.viewOwn': ['farmer'],
  'requests.respond': ['owner', 'admin'],
  'requests.viewAll': ['admin'],
  'tubewells.registerOwn': ['owner'],
  'tubewells.manage': ['owner', 'admin'],
  'tubewells.manageAll': ['admin'],
  'users.manage': ['admin'],
  'reports.view': ['admin'],
  'assistant.use': ['farmer'],
};

export const ROLES = ['farmer', 'owner', 'admin'];

export function can(user, permission) {
  if (!user) return false;
  return PERMISSIONS[permission]?.includes(user.role) ?? false;
}
