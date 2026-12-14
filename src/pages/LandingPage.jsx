
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/useAuth.js';
import Logo from '../components/Logo.jsx';
import SiteFooter from '../components/SiteFooter.jsx';

const ROLES = [
  {
    key: 'farmer',
    number: '01',
    icon: '🌱',
    title: 'For Farmers',
    text: 'Record harvests, monitor inventory, manage your produce and keep track of customer orders.',
    tag: 'Farm management',
  },
  {
    key: 'customer',
    number: '02',
    icon: '🧺',
    title: 'For Customers',
    text: 'Discover fresh local produce, shop directly from farmers and conveniently track your orders.',
    tag: 'Fresh marketplace',
  },
  {
    key: 'admin',
    number: '03',
    icon: '✦',
    title: 'For Administrators',
    text: 'Oversee users, products, inventory and orders through one organized management platform.',
    tag: 'Platform oversight',
  },
];

export default function LandingPage() {
  const { session, profile } = useAuth();
  const signedIn = Boolean(session && profile);

  return (
    <div className="landing">
      <header className="landing-header container">
        <Link to="/" className="landing-brand" aria-label="AGRIHUB home">
          <Logo />
        </Link>

        <nav className="landing-actions" aria-label="Account">
          {signedIn ? (
            <Link className="btn landing-btn landing-btn-primary" to="/app">
              Open dashboard <span aria-hidden="true">↗</span>
            </Link>
          ) : (
            <>
              <Link className="btn landing-btn landing-btn-ghost" to="/login">
                Log in
              </Link>
              <Link className="btn landing-btn landing-btn-primary" to="/register">
                Get started <span aria-hidden="true">↗</span>
              </Link>
            </>
          )}
        </nav>
      </header>

      <main>
        <section className="landing-hero">
          <div className="landing-glow landing-glow-one" aria-hidden="true" />
          <div className="landing-glow landing-glow-two" aria-hidden="true" />

          <div className="container landing-hero-grid">
            <div className="landing-hero-content">
              <div className="landing-eyebrow">
                <span className="landing-eyebrow-dot" />
                SMART AGRICULTURE MANAGEMENT
              </div>

              <h1>
                Growing better.
                <br />
                <span>Connecting</span> communities.
              </h1>

              <p className="landing-hero-text">
                From harvest to marketplace, AGRIHUB brings farmers,
                customers and administrators together in one connected
                agricultural platform.
              </p>

              {!signedIn && (
                <div className="landing-hero-actions">
                  <Link className="btn landing-btn landing-btn-primary landing-btn-large" to="/register">
                    Join AGRIHUB <span aria-hidden="true">↗</span>
                  </Link>
                  <Link className="btn landing-btn landing-btn-outline landing-btn-large" to="/login">
                    Explore your account
                  </Link>
                </div>
              )}

              <div className="landing-trust">
                <span className="landing-trust-mark">✦</span>
                <span>Harvest</span>
                <i />
                <span>Inventory</span>
                <i />
                <span>Marketplace</span>
              </div>
            </div>

            <div className="landing-visual" aria-label="AGRIHUB agricultural platform illustration">
              <div className="landing-orbit landing-orbit-one" />
              <div className="landing-orbit landing-orbit-two" />

              <div className="landing-visual-card">
                <div className="landing-visual-top">
                  <span className="landing-visual-label">AGRIHUB OVERVIEW</span>
                  <span className="landing-live"><i /> CONNECTED</span>
                </div>

                <div className="landing-plant-art" aria-hidden="true">
                  <div className="landing-plant-glow" />
                  <span className="landing-leaf leaf-one">✦</span>
                  <span className="landing-leaf leaf-two">✦</span>
                  <span className="landing-leaf leaf-three">✦</span>
                  <span className="landing-plant-stem" />
                  <span className="landing-plant-ground" />
                </div>

                <div className="landing-visual-caption">
                  <span>LOCAL FARMING, CONNECTED</span>
                  <strong>Better harvests start here.</strong>
                </div>

                <div className="landing-visual-bottom">
                  <div>
                    <span className="landing-mini-icon">🌿</span>
                    <span>Farm to marketplace</span>
                  </div>
                  <span className="landing-mini-arrow">↗</span>
                </div>
              </div>

              <div className="landing-float landing-float-top">
                <span className="landing-float-icon">🌱</span>
                <span><strong>Harvest</strong><small>Track every batch</small></span>
              </div>

              <div className="landing-float landing-float-bottom">
                <span className="landing-float-icon pink">✦</span>
                <span><strong>Marketplace</strong><small>Fresh local produce</small></span>
              </div>
            </div>
          </div>
        </section>

        <section className="landing-roles-section">
          <div className="container">
            <div className="landing-section-heading">
              <div>
                <p className="landing-section-kicker">ONE PLATFORM, MANY POSSIBILITIES</p>
                <h2>Everything works <span>together.</span></h2>
              </div>
              <p>
                A connected system designed to make agricultural
                management simpler for everyone.
              </p>
            </div>

            <div className="landing-role-grid">
              {ROLES.map((role) => (
                <article className={`landing-role-card landing-role-${role.key}`} key={role.key}>
                  <div className="landing-role-top">
                    <span className="landing-role-icon">{role.icon}</span>
                    <span className="landing-role-number">{role.number}</span>
                  </div>
                  <span className="landing-role-tag">{role.tag}</span>
                  <h3>{role.title}</h3>
                  <p>{role.text}</p>
                  <div className="landing-role-line" />
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="container landing-notice-section">
          <div className="landing-notice">
            <span className="landing-notice-icon">₱</span>
            <div>
              <strong>Simple and transparent Cash on Delivery.</strong>
              <p>
                Customers pay the farmer in cash when the order arrives.
                Payments are handled offline and AGRIHUB does not process payments.
              </p>
            </div>
          </div>
        </section>

        {!signedIn && (
          <section className="container landing-bottom-cta">
            <div>
              <p className="landing-section-kicker">YOUR AGRICULTURAL JOURNEY STARTS HERE</p>
              <h2>Let's grow <span>together.</span></h2>
              <p>Be part of a more connected local agricultural community.</p>
            </div>
            <Link className="btn landing-btn landing-btn-primary landing-btn-large" to="/register">
              Create your account <span aria-hidden="true">↗</span>
            </Link>
          </section>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
