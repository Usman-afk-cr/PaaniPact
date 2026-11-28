import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { ROLE_HOME, useAuth } from '../context/AuthContext';
import { LoadingBlock } from '../components/ui';

/** Full-page placeholder while we find out who is logged in. */
function AuthLoading() {
  return (
    <div className="auth-loading" role="status" aria-label="Loading">
      <LoadingBlock rows={4} height={22} />
    </div>
  );
}

/**
 * Route guard: only logged-in users (optionally with one of `roles`) may see the child routes.
 * - Not logged in → login page (and back here after logging in).
 * - Wrong role    → that user's own dashboard.
 */
export function RequireAuth({ roles }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <AuthLoading />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  if (roles && !roles.includes(user.role)) return <Navigate to={ROLE_HOME[user.role] ?? '/'} replace />;
  return <Outlet />;
}

/** For login/register pages: logged-in users are sent to their dashboard. */
export function GuestOnly() {
  const { user, loading } = useAuth();
  if (loading) return <AuthLoading />;
  if (user) return <Navigate to={ROLE_HOME[user.role] ?? '/'} replace />;
  return <Outlet />;
}

/** Shows children only for the given roles. */
export function RoleGate({ roles, fallback = null, children }) {
  const { user } = useAuth();
  return user && (!roles || roles.includes(user.role)) ? children : fallback;
}
