import { useCallback, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronDown, LogOut, Repeat, Settings, User } from 'lucide-react';
import { ROLE_HOME, useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useClickOutside } from '../hooks/useClickOutside';
import { env } from '../config/env';
import { initials } from '../utils/format';
import { ROLE_LABELS } from '../utils/constants';
import { errorMessage } from '../components/ui';

export function ProfileMenu() {
  const navigate = useNavigate();
  const toast = useToast();
  const { user, logout, loginAsDemo } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const close = useCallback(() => setOpen(false), []);
  useClickOutside(ref, close, open);

  const handleLogout = async () => {
    close();
    await logout();
    toast.info('You have been logged out.');
    navigate('/login', { replace: true });
  };

  // Mock mode only: jump to the other demo account to show both sides of a workflow.
  const switchRole = async () => {
    close();
    const target = user.role === 'farmer' ? 'owner' : 'farmer';
    try {
      const switched = await loginAsDemo(target);
      toast.success(`Switched to ${switched.name} (${ROLE_LABELS[switched.role]}) – demo account.`);
      navigate(ROLE_HOME[switched.role], { replace: true });
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  if (!user) return null;

  return (
    <div className="menu" ref={ref}>
      <button type="button" className="profile-btn" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="menu">
        <span className={`avatar avatar--${user.role}`} aria-hidden="true">
          {initials(user.name) || <User size={16} />}
        </span>
        <span className="profile-btn__text">
          <span className="profile-btn__name">{user.name}</span>
          <span className="profile-btn__role">{ROLE_LABELS[user.role]}</span>
        </span>
        <ChevronDown size={16} className="profile-btn__chevron" aria-hidden="true" />
      </button>
      {open && (
        <div className="dropdown dropdown--right profile-menu" role="menu">
          <div className="dropdown__header profile-menu__header">
            <span className="fw-600">{user.name}</span>
            <span className="text-xs muted">{user.phone}</span>
          </div>
          <Link to="/settings" className="dropdown__item" role="menuitem" onClick={close}>
            <User size={16} aria-hidden="true" /> <span className="dropdown__label">Profile</span>
          </Link>
          <Link to="/settings#preferences" className="dropdown__item" role="menuitem" onClick={close}>
            <Settings size={16} aria-hidden="true" /> <span className="dropdown__label">Preferences</span>
          </Link>

          {env.useMockData && (
            <>
              <p className="dropdown__section">
                <Repeat size={13} aria-hidden="true" /> Demo
              </p>
              <button type="button" className="dropdown__item" role="menuitem" onClick={switchRole}>
                <span className={`avatar avatar--sm avatar--${user.role === 'farmer' ? 'owner' : 'farmer'}`} aria-hidden="true">
                  {user.role === 'farmer' ? 'TO' : 'F'}
                </span>
                <span className="dropdown__label">Switch to demo {user.role === 'farmer' ? 'Tubewell Owner' : 'Farmer'}</span>
              </button>
            </>
          )}

          <div className="dropdown__divider" />
          <button type="button" className="dropdown__item dropdown__item--danger" role="menuitem" onClick={handleLogout}>
            <LogOut size={16} aria-hidden="true" /> <span className="dropdown__label">Log out</span>
          </button>
        </div>
      )}
    </div>
  );
}
