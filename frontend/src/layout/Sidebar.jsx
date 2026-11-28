import { NavLink, Link } from 'react-router-dom';
import { Droplet, Inbox, MapPin, X } from 'lucide-react';
import { NAV_BY_ROLE, ROLE_HOMES } from './navigation';
import { ROLE_HOME, useAuth } from '../context/AuthContext';

function NavItem({ item, onNavigate }) {
  const Icon = item.icon;
  return (
    <li>
      <NavLink to={item.path} end={ROLE_HOMES.includes(item.path)} className={({ isActive }) => `nav-link ${isActive ? 'nav-link--active' : ''}`} onClick={onNavigate}>
        <Icon size={19} aria-hidden="true" />
        <span>{item.label}</span>
      </NavLink>
    </li>
  );
}

/** Role-specific call-to-action card at the bottom of the sidebar. */
function SidebarCta({ role, onNavigate }) {
  const isOwner = role === 'owner';
  const Icon = isOwner ? Inbox : MapPin;
  return (
    <div className="sidebar-cta">
      <span className="sidebar-cta__icon" aria-hidden="true">
        <Icon size={18} />
      </span>
      <p className="sidebar-cta__title">{isOwner ? 'New requests?' : 'Need water?'}</p>
      <p className="sidebar-cta__text">{isOwner ? 'Review pending booking requests for your tubewells.' : 'Find nearby tubewells and book an irrigation slot.'}</p>
      <Link to={isOwner ? '/owner/bookings' : '/farmer/find'} className="btn btn--primary btn--sm sidebar-cta__btn" onClick={onNavigate}>
        {isOwner ? 'View requests' : 'Find tubewells'}
      </Link>
    </div>
  );
}

/**
 * Left navigation for the logged-in role. On desktop it is always visible; on tablet/mobile
 * it slides in as a drawer when `open` is true.
 */
export function Sidebar({ open, onClose }) {
  const { role } = useAuth();
  const nav = NAV_BY_ROLE[role];
  if (!nav) return null;

  return (
    <>
      <div className={`sidebar-overlay ${open ? 'sidebar-overlay--visible' : ''}`} onClick={onClose} aria-hidden="true" />
      <aside className={`sidebar ${open ? 'sidebar--open' : ''}`} aria-label="Main navigation">
        <div className="sidebar__brand">
          <Link to={ROLE_HOME[role]} className="brand" onClick={onClose}>
            <span className="brand__logo" aria-hidden="true">
              <Droplet size={20} strokeWidth={2.4} />
            </span>
            <span className="brand__text">
              <span className="brand__name">PaaniPact</span>
              <span className="brand__tagline">{nav.portal}</span>
            </span>
          </Link>
          <button type="button" className="icon-btn sidebar__close" onClick={onClose} aria-label="Close menu">
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar__nav">
          {nav.groups.map((group) => (
            <div key={group.label} className="nav-group">
              <p className="nav-group__label">{group.label}</p>
              <ul className="nav-list">
                {group.items.map((item) => (
                  <NavItem key={item.path} item={item} onNavigate={onClose} />
                ))}
              </ul>
            </div>
          ))}
        </nav>

        <div className="sidebar__footer">
          <SidebarCta role={role} onNavigate={onClose} />
          <ul className="nav-list">
            {nav.footer.map((item) => (
              <NavItem key={item.path} item={item} onNavigate={onClose} />
            ))}
          </ul>
        </div>
      </aside>
    </>
  );
}
