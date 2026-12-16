import { useState } from 'react';
import { useAuth } from '../auth/useAuth.js';
import Logo from '../components/Logo.jsx';

// Shown to a signed-in user who cannot use the app (deactivated, or profile problem).
export default function AccountBlockedPage({ title, message }) {
  const { signOut } = useAuth();
  const [busy, setBusy] = useState(false);

  async function handleSignOut() {
    setBusy(true);
    try {
      await signOut();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page-center">
      <div className="card card-narrow stack">
        <Logo />
        <h1 className="h2">{title}</h1>
        <p>{message}</p>
        <button type="button" className="btn btn-primary" onClick={handleSignOut} disabled={busy}>
          {busy ? 'Signing out…' : 'Log out'}
        </button>
      </div>
    </div>
  );
}
