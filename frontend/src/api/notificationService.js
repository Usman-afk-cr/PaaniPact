import { apiClient } from './apiClient';
import { emitDataChange } from './dataEvents';
import { env } from '../config/env';
import { simulateRequest } from '../mock/mockDb';
import { notificationsDb } from '../mock/collections';
import { currentUser } from '../mock/session';

/**
 * Notification service – alerts under the bell icon, for the logged-in user only.
 * Texts are translation keys (titleKey/messageKey + values) so they follow the UI language.
 *
 * Expected backend endpoints:
 *   GET   /notifications              → Notification[]
 *   PATCH /notifications/:id/read     → Notification
 *   PATCH /notifications/read-all     → 204
 */

const mine = () => {
  const user = currentUser();
  return user ? notificationsDb.filter((n) => n.userId === user.id) : [];
};

const mockService = {
  list: () => simulateRequest(() => [...mine()].sort((a, b) => b.createdAt.localeCompare(a.createdAt))),
  markAsRead: (id) => simulateRequest(() => notificationsDb.update(id, { read: true })),
  markAllAsRead: () =>
    simulateRequest(() => {
      mine()
        .filter((n) => !n.read)
        .forEach((n) => notificationsDb.update(n.id, { read: true }));
      return null;
    }),
};

const changed = async (request) => {
  const result = await request;
  emitDataChange('notifications');
  return result;
};

const apiService = {
  list: () => apiClient.get('/notifications'),
  markAsRead: (id) => changed(apiClient.patch(`/notifications/${id}/read`)),
  markAllAsRead: () => changed(apiClient.patch('/notifications/read-all')),
};

export const notificationService = env.useMock ? mockService : apiService;
