import { Link } from 'react-router-dom';
import { useAuth } from '../auth/useAuth.js';
import Logo from '../components/Logo.jsx';
import SiteFooter from '../components/SiteFooter.jsx';

const ROLES = [
  {
    key: 'farmer',
    title: 'Farmers',
    text: 'Record each harvest, keep an exact stock history, list your produce and handle Cash on Delivery orders.',
  },
  {
    key: 'customer',
    title: 'Customers',
    text: 'Browse fresh produce from local farms, search and filter, build a cart and follow your orders.',
  },
  {
    key: 'admin',
    title: 'Administrators',
    text: 'Oversee users, categories, products, stock and orders, and read reports across the platform.',
  },
];

export default function LandingPage() {
  const { session, profile } = useAuth();
  const signedIn = Boolean(session && profile);

  return (
    <div className="landing">
      <header className="landing-header container">
        <Logo />
        <nav className="landing-actions" aria-label="Account">
          {signedIn ? (
            <Link className="btn btn-primary" to="/app">
              Open my dashboard
            </Link>
          ) : (
            <>
              <Link className="btn btn-ghost" to="/login">
                Log in
              </Link>
              <Link className="btn btn-primary" to="/register">
                Create account
              </Link>
            </>
          )}
        </nav>
      </header>

      <main>
        <section className="hero">
          <div className="container hero-inner">
            <p className="eyebrow eyebrow-light">Harvest · Inventory · Marketplace</p>
            <h1 className="hero-title">From the field to your table, tracked every step.</h1>
            <p className="hero-text">
              AGRIHUB connects local farmers and customers in one secure system: farmers manage harvests and
              stock, customers order directly, and administrators keep everything fair and visible.
            </p>
            {!signedIn && (
              <div className="hero-actions">
                <Link className="btn btn-gold btn-lg" to="/register">
                  Join AGRIHUB
                </Link>
                <Link className="btn btn-outline-light btn-lg" to="/login">
                  I already have an account
                </Link>
              </div>
            )}
          </div>
        </section>

        <section className="container section">
          <h2 className="h2">One platform, three roles</h2>
          <div className="role-grid">
            {ROLES.map((role) => (
              <article key={role.key} className={`role-card role-${role.key}`}>
                <h3>{role.title}</h3>
                <p>{role.text}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="container section section-tight">
          <div className="notice-band">
            <strong>Cash on Delivery.</strong> Customers pay the farmer in cash when the order arrives. Payments
            are handled offline and AGRIHUB does not process payments.
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
