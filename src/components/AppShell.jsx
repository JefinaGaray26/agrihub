import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../auth/useAuth.js';
import { NAV_BY_ROLE, ROLE_LABEL } from '../auth/roles.js';
import Logo from './Logo.jsx';
import SiteFooter from './SiteFooter.jsx';

// The frame around every logged-in page: header, role-based navigation, content, footer.
export default function AppShell() {
  const { profile, signOut } = useAuth();
  const [signingOut, setSigningOut] = useState(false);
  const links = NAV_BY_ROLE[profile.role] || [];

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await signOut();
    } finally {
      setSigningOut(false);
    }
  }

  const navClass = ({ isActive }) => (isActive ? 'nav-link is-active' : 'nav-link');

  return (
    <div className="shell">
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="shell-header">
        <div className="shell-bar container">
          <Link to="/app" className="brand-link" aria-label="AGRIHUB home">
            <Logo light />
          </Link>
          <div className="shell-user">
            <span className="user-name" title={profile.full_name}>
              {profile.full_name}
            </span>
            <span className={`badge badge-${profile.role}`}>{ROLE_LABEL[profile.role]}</span>
            <button
              type="button"
              className="btn btn-outline-light btn-sm"
              onClick={handleSignOut}
              disabled={signingOut}
            >
              {signingOut ? 'Signing out…' : 'Log out'}
            </button>
          </div>
        </div>
        <nav className="shell-nav container" aria-label="Main navigation">
          {links.map((link) => (
            <NavLink key={link.to} to={link.to} className={navClass} end={link.end !== false}>
              {link.label}
            </NavLink>
          ))}
          <NavLink to="/profile" className={navClass}>
            My profile
          </NavLink>
        </nav>
      </header>
      <main id="main" className="shell-main container">
        <Outlet />
      </main>
      <SiteFooter />
    </div>
  );
}
