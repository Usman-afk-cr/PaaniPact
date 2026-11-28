import { useLocation } from 'react-router-dom';
import { Menu, Moon, Sun } from 'lucide-react';
import { IconButton } from '../components/ui';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { findNavItem } from './navigation';
import { GlobalSearch } from './GlobalSearch';
import { NotificationsMenu } from './NotificationsMenu';
import { ProfileMenu } from './ProfileMenu';

export function Topbar({ onMenuClick }) {
  const { pathname } = useLocation();
  const { isDark, toggleTheme } = useTheme();
  const { role } = useAuth();
  const current = findNavItem(role, pathname);

  return (
    <header className="topbar">
      <div className="topbar__left">
        <IconButton icon={Menu} label="Open menu" className="topbar__menu" onClick={onMenuClick} />
        <nav aria-label="Breadcrumb" className="breadcrumb">
          <span className="breadcrumb__root">PaaniPact</span>
          <span className="breadcrumb__sep" aria-hidden="true">
            /
          </span>
          <span className="breadcrumb__current" aria-current="page">
            {current ? current.label : 'Page not found'}
          </span>
        </nav>
      </div>

      <div className="topbar__center">
        <GlobalSearch />
      </div>

      <div className="topbar__right">
        <IconButton icon={isDark ? Sun : Moon} label={isDark ? 'Switch to light mode' : 'Switch to dark mode'} onClick={toggleTheme} />
        <NotificationsMenu />
        <ProfileMenu />
      </div>
    </header>
  );
}
