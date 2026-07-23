import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { ROLE_HOME } from '@/lib/constants';
import { FullPageSpinner } from '@/components/ui/Spinner';

interface ProtectedRouteProps {
  allowedRoles?: string[];
  children: React.ReactNode;
}

/**
 * Guards a route by authentication and (optionally) by role.
 * - Not signed in → redirect to /login preserving intended destination.
 * - Signed in but wrong role → redirect to their own role home.
 * - Auth still loading → show a spinner.
 */
export default function ProtectedRoute({ allowedRoles, children }: ProtectedRouteProps) {
  const { isAuthenticated, role, loading } = useAuth();
  const location = useLocation();

  if (loading) return <FullPageSpinner />;

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && Array.isArray(allowedRoles) && (!role || !allowedRoles.includes(role))) {
    return <Navigate to={role ? (ROLE_HOME[role] || '/login') : '/login'} replace />;
  }

  return <>{children}</>;
}

interface GuestRouteProps {
  children: React.ReactNode;
}

/**
 * Guards a public/guest route (e.g. /login, /register).
 * - Signed in → redirect to user's role home dashboard.
 * - Not signed in → render public page.
 * - Auth still loading → show spinner.
 */
export function GuestRoute({ children }: GuestRouteProps) {
  const { isAuthenticated, role, loading } = useAuth();
  const location = useLocation();

  if (loading) return <FullPageSpinner />;

  // Authenticated and role is known → redirect to their dashboard
  if (isAuthenticated && role) {
    const from = (location.state as { from?: { pathname?: string } })?.from?.pathname;
    const isAuthPath = from && ['/login', '/register', '/forgot-password', '/reset-password'].includes(from);
    const dest = (from && !isAuthPath) ? from : (ROLE_HOME[role] || '/');
    return <Navigate to={dest} replace />;
  }

  // Authenticated but role not loaded yet (profile being created) → wait
  if (isAuthenticated && !role) return <FullPageSpinner />;

  return <>{children}</>;
}

export function RoleRoute({ role }: { role: string }) {
  return <ProtectedRoute allowedRoles={[role]}>{null}</ProtectedRoute>;
}
