import { Outlet } from 'react-router-dom';
import { useAuth } from './useAuth.js';
import AccessDeniedPage from '../pages/AccessDeniedPage.jsx';

// Shows the nested pages only when the user's role is in the "allow" list.
// This is a convenience for the interface. The real protection is Row Level Security in the database.
export default function RequireRole({ allow }) {
  const { profile } = useAuth();

  if (!profile || !allow.includes(profile.role)) {
    return <AccessDeniedPage />;
  }
  return <Outlet />;
}
