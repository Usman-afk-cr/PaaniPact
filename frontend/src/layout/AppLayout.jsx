import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { FlaskConical } from 'lucide-react';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { env } from '../config/env';
import { useAuth } from '../context/AuthContext';
import './layout.css';

/**
 * The frame around every logged-in page: role-specific sidebar, top bar and page content.
 * React Router renders the matching page where <Outlet /> is.
 */
export function AppLayout() {
  const { role } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    setSidebarOpen(false);
    document.querySelector('.app-main')?.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className={`app-shell app-shell--${role}`}>
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="app-body">
        <Topbar onMenuClick={() => setSidebarOpen(true)} />
        {env.useMockData && (
          <div className="mock-banner" role="note">
            <FlaskConical size={14} aria-hidden="true" />
            Demo mode – all data is stored in this browser. No backend is connected.
          </div>
        )}
        <main id="main-content" className="app-main">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
