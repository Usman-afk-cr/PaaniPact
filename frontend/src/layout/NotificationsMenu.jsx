import { useCallback, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CircleCheck, CircleExclamationPoint, Info, TriangleExclamationPoint } from 'lucide-react';
import { IconButton } from '../components/ui';
import { notificationService } from '../services/notificationService';
import { useAsync } from '../hooks/useAsync';
import { useClickOutside } from '../hooks/useClickOutside';
import { useAuth } from '../context/AuthContext';
import { formatRelativeTime } from '../utils/format';

const TYPE_ICONS = { warning: TriangleExclamationPoint, info: Info, success: CircleCheck, error: CircleExclamationPoint };

export function NotificationsMenu() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const close = useCallback(() => setOpen(false), []);
  useClickOutside(ref, close, open);

  const { data: notifications, loading, error, setData, reload } = useAsync(() => notificationService.getNotifications(), [user?.id], {
    refreshOn: ['notifications'],
  });
  const unread = notifications?.filter((n) => !n.read).length ?? 0;

  const markAllRead = async () => {
    setData((list) => list.map((n) => ({ ...n, read: true })));
    try {
      await notificationService.markAllNotificationsRead();
    } catch {
      reload();
    }
  };

  const openNotification = (notification) => {
    if (!notification.read) {
      setData((list) => list.map((n) => (n.id === notification.id ? { ...n, read: true } : n)));
      notificationService.markNotificationRead(notification.id).catch(() => reload());
    }
    setOpen(false);
    if (notification.link) navigate(notification.link);
  };

  return (
    <div className="menu" ref={ref}>
      <IconButton icon={Bell} label={unread ? `Notifications (${unread} unread)` : 'Notifications'} badge={unread || null} onClick={() => setOpen((o) => !o)} aria-expanded={open} />
      {open && (
        <div className="dropdown dropdown--right notifications">
          <div className="dropdown__header">
            <span className="fw-600">Notifications</span>
            {unread > 0 && (
              <button type="button" className="link-btn" onClick={markAllRead}>
                Mark all as read
              </button>
            )}
          </div>
          {loading && <p className="dropdown__empty">Loading…</p>}
          {error && <p className="dropdown__empty">Could not load notifications.</p>}
          {!loading && !error && notifications?.length === 0 && <p className="dropdown__empty">You're all caught up.</p>}
          <ul className="notifications__list">
            {notifications?.map((n) => {
              const Icon = TYPE_ICONS[n.type] || Info;
              return (
                <li key={n.id}>
                  <button type="button" className={`notification ${n.read ? '' : 'notification--unread'}`} onClick={() => openNotification(n)}>
                    <span className={`notification__icon notification__icon--${n.type}`} aria-hidden="true">
                      <Icon size={16} />
                    </span>
                    <span className="notification__content">
                      <span className="notification__title">{n.title}</span>
                      <span className="notification__message">{n.message}</span>
                      <span className="notification__time">{formatRelativeTime(n.createdAt)}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
