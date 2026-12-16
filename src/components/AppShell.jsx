
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../auth/useAuth.js';
import { NAV_BY_ROLE, ROLE_LABEL } from '../auth/roles.js';
import { unreadBadgeText } from '../lib/notificationUi.js';
import { useNotifications } from '../notifications/useNotifications.js';
import Logo from './Logo.jsx';
import NotificationPanel from './NotificationPanel.jsx';
import SiteFooter from './SiteFooter.jsx';
import './app-shell.css';

const AURA_MODES = [
  { id: 'ruby', name: 'Ruby Eclipse', description: 'Dark ruby red and crimson glow' },
  { id: 'emerald', name: 'Emerald Forest', description: 'Deep emerald and jade illumination' },
  { id: 'sapphire', name: 'Midnight Sapphire', description: 'Dark navy and sapphire blue' },
  { id: 'amethyst', name: 'Amethyst Night', description: 'Deep violet and purple glow' },
  { id: 'gold', name: 'Golden Obsidian', description: 'Black gold and amber illumination' },
  { id: 'plum', name: 'Plum Nebula', description: 'Dark plum and mauve lighting' },
  { id: 'arctic', name: 'Arctic Abyss', description: 'Deep teal and icy cyan glow' },
  { id: 'copper', name: 'Copper Inferno', description: 'Dark copper and burnt orange' },
];

const NAV_ICONS = {
  dashboard: 'layout',
  products: 'package',
  harvest: 'wheat',
  inventory: 'warehouse',
  stock: 'history',
  order: 'shopping',
  location: 'map',
  delivery: 'truck',
  marketplace: 'store',
  profile: 'user',
};

function getNavIcon(label = '') {
  const value = label.toLowerCase();

  if (value.includes('dashboard')) return NAV_ICONS.dashboard;
  if (value.includes('product')) return NAV_ICONS.products;
  if (value.includes('harvest')) return NAV_ICONS.harvest;
  if (value.includes('inventory')) return NAV_ICONS.inventory;
  if (value.includes('stock')) return NAV_ICONS.stock;
  if (value.includes('order')) return NAV_ICONS.order;
  if (value.includes('location') || value.includes('farm')) return NAV_ICONS.location;
  if (value.includes('delivery')) return NAV_ICONS.delivery;
  if (value.includes('marketplace')) return NAV_ICONS.marketplace;
  if (value.includes('profile')) return NAV_ICONS.profile;

  return 'grid';
}

function AppIcon({ name, size = 19 }) {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.7,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
  };

  const paths = {
    layout: (
      <>
        <rect x="3" y="3" width="8" height="8" rx="2" />
        <rect x="13" y="3" width="8" height="5" rx="2" />
        <rect x="13" y="10" width="8" height="11" rx="2" />
        <rect x="3" y="13" width="8" height="8" rx="2" />
      </>
    ),
    package: (
      <>
        <path d="m12 3 9 5-9 5-9-5 9-5Z" />
        <path d="M3 8v9l9 5 9-5V8M12 13v9M7.5 5.5l9 5" />
      </>
    ),
    wheat: (
      <path d="M12 22V4M12 11C7 11 5 8 5 5c4 0 7 2 7 6ZM12 16c5 0 7-3 7-6-4 0-7 3-7 6ZM12 7c-3-1-4-3-4-5 3 0 5 2 4 5Z" />
    ),
    warehouse: (
      <>
        <path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V10Z" />
        <path d="M9 21v-8h6v8M3 10h18" />
      </>
    ),
    history: (
      <>
        <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
        <path d="M3 3v5h5M12 7v5l3 2" />
      </>
    ),
    shopping: (
      <>
        <path d="M3 4h2l2.2 11.2a2 2 0 0 0 2 1.6h8.6a2 2 0 0 0 2-1.6L21 8H6" />
        <circle cx="10" cy="21" r="1" />
        <circle cx="18" cy="21" r="1" />
      </>
    ),
    map: (
      <>
        <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />
        <circle cx="12" cy="10" r="2.5" />
      </>
    ),
    truck: (
      <>
        <path d="M3 6h11v12H3zM14 10h4l3 4v4h-7" />
        <circle cx="7.5" cy="18" r="2" />
        <circle cx="17.5" cy="18" r="2" />
      </>
    ),
    store: (
      <>
        <path d="M3 10h18l-2-6H5l-2 6ZM5 10v10h14V10M9 20v-6h6v6" />
        <path d="M3 10a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0" />
      </>
    ),
    user: (
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21a8 8 0 0 1 16 0" />
      </>
    ),
    grid: (
      <>
        <rect x="4" y="4" width="6" height="6" rx="1" />
        <rect x="14" y="4" width="6" height="6" rx="1" />
        <rect x="4" y="14" width="6" height="6" rx="1" />
        <rect x="14" y="14" width="6" height="6" rx="1" />
      </>
    ),
    bell: (
      <>
        <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
        <path d="M10 21h4" />
      </>
    ),
  };

  return <svg {...common}>{paths[name] || paths.grid}</svg>;
}

function getInitials(name) {
  return (name || 'User')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');
}

function getSavedAura() {
  const validModes = AURA_MODES.map((mode) => mode.id);

  try {
    const saved = localStorage.getItem('agrihub-aura');

    if (saved === 'crimson' || saved === 'ruby') {
      return 'ruby';
    }

    return validModes.includes(saved) ? saved : 'ruby';
  } catch {
    return 'ruby';
  }
}

export default function AppShell() {
  const { profile, signOut } = useAuth();

  const [signingOut, setSigningOut] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [logoutError, setLogoutError] = useState('');
  const [showNotifications, setShowNotifications] = useState(false);
  const [showAura, setShowAura] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [auraMode, setAuraMode] = useState(getSavedAura);
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearchResults, setShowSearchResults] = useState(false);
  const notificationWrapperRef = useRef(null);

  const notifications = useNotifications(profile.id);
  const unreadBadge = unreadBadgeText(notifications.unreadCount);

  const links = NAV_BY_ROLE[profile.role] || [];
  const initials = getInitials(profile.full_name);

  const searchItems = [
    ...links.map((link) => ({
      label: link.label,
      to: link.to,
    })),
    { label: 'My Profile', to: '/profile' },
  ];

  const filteredSearchItems = searchItems.filter((item) =>
    item.label.toLowerCase().includes(searchQuery.trim().toLowerCase())
  );

  useEffect(() => {
    document.documentElement.setAttribute('data-agri-aura', auraMode);

    try {
      localStorage.setItem('agrihub-aura', auraMode);
    } catch {
      // Keep the selected mode for the current session.
    }
  }, [auraMode]);

  // Close the notification panel on Escape or on a click outside it.
  useEffect(() => {
    if (!showNotifications) return undefined;

    function handlePointerDown(event) {
      if (
        notificationWrapperRef.current &&
        !notificationWrapperRef.current.contains(event.target)
      ) {
        setShowNotifications(false);
      }
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape') setShowNotifications(false);
    }

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [showNotifications]);

  function openLogoutConfirmation() {
    setLogoutError('');
    setShowLogoutConfirm(true);
    setShowAura(false);
    setShowNotifications(false);
  }

  function closeLogoutConfirmation() {
    if (signingOut) return;
    setShowLogoutConfirm(false);
    setLogoutError('');
  }

  async function handleSignOut() {
    if (signingOut) return;

    setSigningOut(true);
    setLogoutError('');

    try {
      const { error } = await signOut();

      if (error) {
        setLogoutError(error.message || 'Unable to log out. Please try again.');
        return;
      }

      // RequireAuth automatically redirects to /login when the session is cleared.
      setShowLogoutConfirm(false);
    } catch (error) {
      setLogoutError(error?.message || 'Unable to log out. Please try again.');
    } finally {
      setSigningOut(false);
    }
  }

  const navClass = ({ isActive }) =>
    isActive ? 'nav-link is-active' : 'nav-link';

  return (
    <div className="shell agri-shell">
      <a className="skip-link" href="#main">
        Skip to content
      </a>

      {/* LEFT SIDEBAR */}
      <aside className={`agri-sidebar ${sidebarOpen ? 'sidebar-open' : ''}`}>
        <div className="agri-sidebar-brand">
          <Link
            to="/app"
            className="brand-link"
            aria-label="AGRIHUB home"
            onClick={() => setSidebarOpen(false)}
          >
            <Logo light />
          </Link>

          <button
            type="button"
            className="sidebar-close"
            aria-label="Close navigation"
            onClick={() => setSidebarOpen(false)}
          >
            ×
          </button>
        </div>

        <div className="agri-sidebar-section">
          <span className="sidebar-section-label">WORKSPACE</span>

          <nav className="shell-nav" aria-label="Main navigation">
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={navClass}
                end={link.end !== false}
                onClick={() => setSidebarOpen(false)}
              >
                <span className="nav-link-indicator" aria-hidden="true" />
                <span className="nav-link-icon">
                  <AppIcon name={getNavIcon(link.label)} />
                </span>
                <span className="nav-link-text">{link.label}</span>
              </NavLink>
            ))}

            <NavLink
              to="/profile"
              className={navClass}
              onClick={() => setSidebarOpen(false)}
            >
              <span className="nav-link-indicator" aria-hidden="true" />
              <span className="nav-link-icon">
                <AppIcon name="user" />
              </span>
              <span className="nav-link-text">My Profile</span>
            </NavLink>
          </nav>
        </div>

        {/* SIDEBAR ACCOUNT */}
        <div className="agri-sidebar-bottom">
          <div className="sidebar-account">
            <div className="account-avatar">{initials}</div>

            <div className="account-details">
              <strong title={profile.full_name}>{profile.full_name}</strong>
              <span>{ROLE_LABEL[profile.role]}</span>
            </div>
          </div>

          <button
            type="button"
            className="sidebar-logout"
            onClick={openLogoutConfirmation}
            disabled={signingOut}
          >
            <span aria-hidden="true">↪</span>
            Log out
          </button>
        </div>
      </aside>

      {/* MOBILE SIDEBAR OVERLAY */}
      {sidebarOpen && (
        <button
          type="button"
          className="sidebar-overlay"
          aria-label="Close navigation menu"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* MAIN CONTENT */}
      <div className="agri-main-area">
        {/* TOPBAR */}
        <header className="agri-topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="sidebar-toggle"
              aria-label="Open navigation"
              onClick={() => setSidebarOpen(true)}
            >
              <span />
              <span />
              <span />
            </button>

            <div className="topbar-heading">
              <span className="topbar-eyebrow">AGRICULTURAL MANAGEMENT</span>
              <strong>AGRIHUB</strong>
            </div>
          </div>

          <div className="topbar-right">
            {/* SEARCH */}
            <div className="topbar-search-wrapper">
              <div className="topbar-search">
                <span aria-hidden="true">⌕</span>
                <input
                  type="search"
                  placeholder="Search AGRIHUB"
                  aria-label="Search AGRIHUB pages"
                  value={searchQuery}
                  onChange={(event) => {
                    setSearchQuery(event.target.value);
                    setShowSearchResults(true);
                  }}
                  onFocus={() => setShowSearchResults(true)}
                  onBlur={() => {
                    window.setTimeout(() => setShowSearchResults(false), 150);
                  }}
                />
              </div>

              {showSearchResults && searchQuery.trim() && (
                <div className="topbar-search-results">
                  {filteredSearchItems.length > 0 ? (
                    filteredSearchItems.map((item) => (
                      <Link
                        key={item.to}
                        to={item.to}
                        className="topbar-search-result"
                        onClick={() => {
                          setSearchQuery('');
                          setShowSearchResults(false);
                        }}
                      >
                        <AppIcon name={getNavIcon(item.label)} size={16} />
                        <span>{item.label}</span>
                      </Link>
                    ))
                  ) : (
                    <div className="topbar-search-no-results">
                      No matching pages found.
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* AURA SETTINGS */}
            <div className="aura-wrapper">
              <button
                type="button"
                className={`aura-trigger ${showAura ? 'aura-trigger-active' : ''}`}
                aria-label="Open Aura lighting settings"
                aria-expanded={showAura}
                onClick={() => {
                  setShowAura((current) => !current);
                  setShowNotifications(false);
                }}
              >
                <span className="aura-orb" aria-hidden="true" />
                <span className="aura-trigger-label">Aura</span>
              </button>

              {showAura && (
                <div className="aura-dropdown">
                  <div className="aura-dropdown-header">
                    <div>
                      <span className="aura-overline">AGRIHUB EXPERIENCE</span>
                      <strong>Ambient Lighting</strong>
                    </div>
                    <span className="aura-sparkle">✦</span>
                  </div>

                  <p className="aura-description">
                    Choose a different dark atmosphere for your AGRIHUB workspace.
                  </p>

                  <div className="aura-options">
                    {AURA_MODES.map((mode) => (
                      <button
                        key={mode.id}
                        type="button"
                        className={`aura-option aura-option-${mode.id} ${
                          auraMode === mode.id ? 'is-selected' : ''
                        }`}
                        onClick={() => setAuraMode(mode.id)}
                        aria-pressed={auraMode === mode.id}
                      >
                        <span
                          className={`aura-option-orb aura-${mode.id}`}
                          aria-hidden="true"
                        />
                        <span className="aura-option-copy">
                          <strong>{mode.name}</strong>
                          <small>{mode.description}</small>
                        </span>
                        {auraMode === mode.id && (
                          <span className="aura-check" aria-hidden="true">✓</span>
                        )}
                      </button>
                    ))}
                  </div>

                  <div className="aura-dropdown-footer">
                    <AppIcon name="grid" size={15} />
                    <span>Applies across your AGRIHUB pages</span>
                  </div>
                </div>
              )}
            </div>

            {/* NOTIFICATIONS */}
            <div className="notification-wrapper" ref={notificationWrapperRef}>
              <button
                type="button"
                className={`notification-button ${
                  showNotifications ? 'notification-active' : ''
                }`}
                aria-label={
                  notifications.unreadCount > 0
                    ? `Notifications, ${notifications.unreadCount} unread`
                    : 'Notifications'
                }
                aria-expanded={showNotifications}
                aria-haspopup="dialog"
                onClick={() => {
                  setShowNotifications((current) => !current);
                  setShowAura(false);
                }}
              >
                <AppIcon name="bell" size={20} />
                {unreadBadge && (
                  <span className="notification-badge" aria-hidden="true">
                    {unreadBadge}
                  </span>
                )}
              </button>

              {showNotifications && (
                <NotificationPanel
                  items={notifications.items}
                  unreadCount={notifications.unreadCount}
                  loading={notifications.loading}
                  error={notifications.error}
                  busy={notifications.busy}
                  live={notifications.live}
                  onClose={() => setShowNotifications(false)}
                  onRetry={notifications.refresh}
                  onMarkRead={notifications.markRead}
                  onMarkAllRead={notifications.markAllRead}
                  onDelete={notifications.remove}
                />
              )}
            </div>

            {/* USER PROFILE */}
            <div className="topbar-profile">
              <div className="topbar-avatar">{initials}</div>
              <div className="topbar-profile-info">
                <strong>{profile.full_name}</strong>
                <span>{ROLE_LABEL[profile.role]}</span>
              </div>
            </div>
          </div>
        </header>

        {/* PAGE CONTENT */}
        <main id="main" className="shell-main agri-page-content">
          <Outlet />
        </main>

        <SiteFooter />
      </div>

      {/* LOGOUT CONFIRMATION */}
      {showLogoutConfirm && (
        <div className="logout-confirm-overlay">
          <section
            className="logout-confirm-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="logout-confirm-title"
            aria-describedby="logout-confirm-message"
          >
            <div className="logout-confirm-icon" aria-hidden="true">
              ↪
            </div>

            <h2 id="logout-confirm-title">Confirm Logout</h2>

            <p id="logout-confirm-message">
              Are you sure you want to log out this account?
            </p>

            {logoutError && (
              <p className="logout-confirm-error" role="alert">
                {logoutError}
              </p>
            )}

            <div className="logout-confirm-actions">
              <button
                type="button"
                className="logout-confirm-cancel"
                onClick={closeLogoutConfirmation}
                disabled={signingOut}
              >
                Cancel
              </button>

              <button
                type="button"
                className="logout-confirm-yes"
                onClick={handleSignOut}
                disabled={signingOut}
              >
                {signingOut ? 'Logging out…' : 'Yes, Log Out'}
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
