import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from './AuthContext';

export function ProtectedRoute() {
  const { user } = useAuth();
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  return <Outlet />;
}

export const FIELD_ROLES = ['TECHNICIAN', 'MAINTENANCE_MANAGER', 'ADMIN'];
export const MANAGE_ROLES = ['MAINTENANCE_MANAGER', 'ADMIN'];
export const DASHBOARD_ROLES = ['MAINTENANCE_MANAGER', 'ADMIN', 'DIRECTION'];

/** Masque côté client ; l'autorisation réelle reste appliquée par @PreAuthorize côté API. */
export function RequireRole({ roles }: { roles: string[] }) {
  const { hasAnyRole } = useAuth();
  if (!hasAnyRole(...roles)) {
    return <Navigate to="/" replace />;
  }
  return <Outlet />;
}
