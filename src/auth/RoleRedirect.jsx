import { Navigate } from 'react-router-dom';
import { useAuth } from './useAuth.js';
import { ROLE_HOME } from './roles.js';

// The page at /app: sends each user to the dashboard for their role.
export default function RoleRedirect() {
  const { profile } = useAuth();
  const target = profile ? ROLE_HOME[profile.role] : null;

  return <Navigate to={target || '/'} replace />;
}
