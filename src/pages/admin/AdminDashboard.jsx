
import { Link } from 'react-router-dom';
import { useAuth } from '../../auth/useAuth.js';
import PageHero from '../../components/PageHero.jsx';
import './admin-dashboard.css';

export default function AdminDashboard() {
  const { profile } = useAuth();

  const adminName = profile?.full_name || 'Administrator';

  return (
    <main className="admin-dashboard">
      <PageHero
        eyebrow="AGRIHUB · ADMINISTRATION"
        title={`Welcome back, ${adminName}`}
        description="Your central workspace for overseeing the AGRIHUB agricultural marketplace and its operations."
        image="https://images.unsplash.com/photo-1499529112087-3cb3b73cec95?auto=format&fit=crop&w=1800&q=85"
        imageAlt="Agricultural landscape with cultivated green fields"
      />

      <div className="admin-dashboard-content">
        <section className="admin-welcome-card">
          <div className="admin-welcome-content">
            <span className="admin-welcome-tag">
              <span className="admin-status-dot" />
              ADMIN CONTROL CENTER
            </span>

            <h2>
              Your platform.
              <br />
              <span>Your control.</span>
            </h2>

            <p>
              Keep track of marketplace operations and manage the services
              that connect farmers with customers.
            </p>

            <div className="admin-welcome-points">
              <span>Farmer operations</span>
              <span>Marketplace orders</span>
              <span>Delivery management</span>
            </div>
          </div>

          <div
            className="admin-welcome-decoration"
            aria-hidden="true"
          >
            <div className="admin-decoration-ring admin-ring-one" />
            <div className="admin-decoration-ring admin-ring-two" />
            <div className="admin-decoration-center">
              <span>🌱</span>
            </div>
            <span className="admin-decoration-spark admin-spark-one">✦</span>
            <span className="admin-decoration-spark admin-spark-two">✧</span>
          </div>
        </section>

        <section className="admin-management-section">
          <div className="admin-section-heading">
            <div>
              <p className="admin-eyebrow">
                <span className="admin-heading-line" />
                PLATFORM MANAGEMENT
              </p>
              <h2>Manage your operations</h2>
              <p className="admin-section-description">
                Choose a management area to review and maintain your platform.
              </p>
            </div>

            <span className="admin-section-count">
              02 <span>MANAGEMENT AREAS</span>
            </span>
          </div>

          <div className="admin-management-grid">
            <article className="admin-management-card admin-orders-card">
              <div className="admin-card-top">
                <div className="admin-management-icon">
                  <span>📦</span>
                </div>
                <span className="admin-card-index">01</span>
              </div>

              <div className="admin-management-info">
                <p className="admin-card-label">ORDER MONITORING</p>
                <h3>Platform Orders</h3>
                <p>
                  Review and manage customer orders across the AGRIHUB
                  marketplace.
                </p>
              </div>

              <Link
                className="admin-management-link"
                to="/admin/orders"
              >
                <span>View all orders</span>
                <span className="admin-link-arrow" aria-hidden="true">→</span>
              </Link>
            </article>

            <article className="admin-management-card admin-delivery-card">
              <div className="admin-card-top">
                <div className="admin-management-icon">
                  <span>🚚</span>
                </div>
                <span className="admin-card-index">02</span>
              </div>

              <div className="admin-management-info">
                <p className="admin-card-label">DELIVERY CONFIGURATION</p>
                <h3>Delivery Zones &amp; Rates</h3>
                <p>
                  Configure delivery zones and manage shipping rates for
                  farmers using the marketplace.
                </p>
              </div>

              <Link
                className="admin-management-link"
                to="/admin/delivery"
              >
                <span>Manage delivery</span>
                <span className="admin-link-arrow" aria-hidden="true">→</span>
              </Link>
            </article>
          </div>
        </section>

        <footer className="admin-dashboard-footer">
          <div className="admin-footer-brand">
            <span className="admin-footer-mark">🌱</span>
            <span>AGRIHUB</span>
          </div>
          <p>
            Smart Agricultural Harvest, Inventory &amp; Marketplace Management
          </p>
        </footer>
      </div>
    </main>
  );
}
