
import { Link } from 'react-router-dom';
import { useAuth } from '../../auth/useAuth.js';
import './customer-dashboard.css';

export default function CustomerDashboard() {
  const { profile } = useAuth();

  return (
    <main className="customer-dashboard">
      <section className="customer-hero">
        <div className="customer-hero-copy">
          <p className="customer-eyebrow">AGRIHUB CUSTOMER CENTER</p>
          <h1>
            Welcome back,
            <span>{profile.full_name}</span>
          </h1>
          <p className="customer-description">
            Discover fresh agricultural products, shop directly from farmers,
            and keep track of your orders in one place.
          </p>

          <Link
            className="customer-primary-btn"
            to="/customer/marketplace"
          >
            Browse Marketplace <span aria-hidden="true">→</span>
          </Link>
        </div>

        <div className="customer-hero-art" aria-hidden="true">
          <div className="customer-art-glow" />
          <div className="customer-art-circle">
            <span>🌾</span>
          </div>
          <span className="customer-art-caption">
            FRESH FROM OUR FARMERS
          </span>
        </div>
      </section>

      <section className="customer-section">
        <div className="customer-section-heading">
          <div>
            <p className="customer-eyebrow">YOUR ACCOUNT</p>
            <h2>Manage your activities</h2>
          </div>
          <span className="customer-account-badge">
            <span className="customer-status-dot" />
            Customer Account
          </span>
        </div>

        <div className="customer-action-grid">
          <Link
            to="/customer/marketplace"
            className="customer-action-card customer-market-card"
          >
            <span className="customer-action-icon">🛒</span>
            <span className="customer-action-label">SHOPPING</span>
            <h3>Marketplace</h3>
            <p>Explore fresh products and discover what local farmers offer.</p>
            <span className="customer-action-link">
              Explore products →
            </span>
          </Link>

          <Link
            to="/customer/orders"
            className="customer-action-card"
          >
            <span className="customer-action-icon">📦</span>
            <span className="customer-action-label">PURCHASES</span>
            <h3>My Orders</h3>
            <p>Review your purchases and check your order status.</p>
            <span className="customer-action-link">
              View orders →
            </span>
          </Link>

          <Link
            to="/customer/addresses"
            className="customer-action-card"
          >
            <span className="customer-action-icon">📍</span>
            <span className="customer-action-label">DELIVERY</span>
            <h3>Delivery Addresses</h3>
            <p>Manage your saved addresses for convenient deliveries.</p>
            <span className="customer-action-link">
              Manage addresses →
            </span>
          </Link>
        </div>
      </section>

      <footer className="customer-dashboard-footer">
        <span>AGRIHUB</span>
        <p>Connecting customers directly with local farmers.</p>
      </footer>
    </main>
  );
}
