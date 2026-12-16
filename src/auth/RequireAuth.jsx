import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from './useAuth.js';
import FullPageLoader from '../components/FullPageLoader.jsx';
import AccountBlockedPage from '../pages/AccountBlockedPage.jsx';

export default function RequireAuth() {
  const { loading, session, profile, profileError } = useAuth();

  if (loading) {
    return <FullPageLoader label="Checking your session…" />;
  }

  if (!session) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ openLogin: true }}
      />
    );
  }

  if (!profile) {
    return (
      <AccountBlockedPage
        title="We could not load your account"
        message={profileError || 'Your profile could not be loaded. Please log out and try again.'}
      />
    );
  }

  if (!profile.is_active) {
    return (
      <AccountBlockedPage
        title="Your account is deactivated"
        message="An administrator has deactivated this account, so you cannot use AGRIHUB right now. Please contact the administrator."
      />
    );
  }

  return <Outlet />;
}