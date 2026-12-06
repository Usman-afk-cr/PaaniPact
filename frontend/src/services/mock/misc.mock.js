import { db } from '../../mocks/store';
import { weatherSeed } from '../../mocks/weather';
import { simulateRequest } from '../../mocks/mockDb';
import { requireUser } from '../../mocks/session';

/* ---------------- Weather (mock) ---------------- */
export const getWeather = () => simulateRequest(() => weatherSeed);

/* ---------------- Notifications (mock) ---------------- */
export const getNotifications = () =>
  simulateRequest(() => {
    const user = requireUser();
    return db.notifications.filter((n) => n.userId === user.id).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  });

export const markNotificationRead = (id) => simulateRequest(() => db.notifications.update(id, { read: true }));

export const markAllNotificationsRead = () =>
  simulateRequest(() => {
    const user = requireUser();
    db.notifications.filter((n) => n.userId === user.id && !n.read).forEach((n) => db.notifications.update(n.id, { read: true }));
    return true;
  });
