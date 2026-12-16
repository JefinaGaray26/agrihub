
import { Link } from 'react-router-dom';
import { useAuth } from '../../auth/useAuth.js';
import { useCart } from '../../cart/useCart.js';
import Alert from '../../components/Alert.jsx';
import InlineLoader from '../../components/InlineLoader.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { DASHBOARD_ORDER_LIMIT, loadCustomerDashboard } from '../../lib/dashboardData.js';
import { orderTotal } from '../../lib/dashboardStats.js';
import { formatDateTime, formatPeso } from '../../lib/format.js';
import { useLoad } from '../../lib/useLoad.js';
import './customer-dashboard.css';

const STATUS_KIND = {
  pending: 'warning',
  confirmed: 'neutral',
  preparing: 'neutral',
  out_for_delivery: 'neutral',
  completed: 'success',
  cancelled: 'danger',
};

const STATUS_LABEL = {
  pending: 'Pending',
  confirmed: 'Confirmed',
  preparing: 'Preparing',
  out_for_delivery: 'Out for delivery',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

function Kpi({ label, value, hint, unavailable }) {
  return (
    <div className="customer-kpi-card">
      <span className="customer-kpi-label">{label}</span>
      <strong className="customer-kpi-value">{unavailable ? '—' : value}</strong>
      {unavailable ? (
        <span className="customer-kpi-hint">Not available</span>
      ) : (
        hint && <span className="customer-kpi-hint">{hint}</span>
      )}
    </div>
  );
}

export default function CustomerDashboard() {
  const { profile } = useAuth();
  const { itemCount } = useCart();

  const { data, loading, error, reload } = useLoad(
    () => loadCustomerDashboard(profile.id),
    [profile.id],
  );

  const orders = data?.orders;
  const summary = orders?.ok ? orders.value.summary : null;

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

      <section className="customer-section" aria-labelledby="customer-kpi-title">
        <div className="customer-section-heading">
          <div>
            <p className="customer-eyebrow">AT A GLANCE</p>
            <h2 id="customer-kpi-title">Your activity</h2>
          </div>

          <button
            type="button"
            className="customer-kpi-refresh"
            onClick={reload}
            disabled={loading}
          >
            {loading ? 'Refreshing…' : '↻ Refresh'}
          </button>
        </div>

        {error && <Alert kind="error">{error}</Alert>}
        {loading && !data && <InlineLoader label="Loading your activity…" />}

        {data && (
          <>
            <div className="customer-kpi-grid">
              <Kpi
                label="Items in cart"
                value={itemCount}
                hint={itemCount === 0 ? 'Your cart is empty' : 'Waiting for checkout'}
              />
              <Kpi label="Active orders" value={summary ? summary.pending + summary.inProgress : 0} hint="Pending or being delivered" unavailable={!orders.ok} />
              <Kpi label="Completed orders" value={summary?.completed ?? 0} unavailable={!orders.ok} />
              <Kpi label="Cancelled orders" value={summary?.cancelled ?? 0} unavailable={!orders.ok} />
              <Kpi label="Paid so far (COD)" value={formatPeso(summary?.paidTotal ?? 0)} hint="Orders the farmer marked as paid" unavailable={!orders.ok} />
              <Kpi label="To pay on delivery" value={formatPeso(summary?.openTotal ?? 0)} hint="Total of unfinished orders" unavailable={!orders.ok} />
              <Kpi label="Saved addresses" value={data.addresses.ok ? data.addresses.value : 0} unavailable={!data.addresses.ok} />
            </div>

            {orders.ok && orders.value.limited && (
              <p className="customer-kpi-note">
                Order figures use your latest {DASHBOARD_ORDER_LIMIT} orders only.
              </p>
            )}

            <div className="customer-recent-card">
              <div className="customer-recent-head">
                <h3>Recent orders</h3>
                <Link to="/customer/orders">View all orders →</Link>
              </div>

              {!orders.ok ? (
                <p className="customer-kpi-note">Your recent orders are not available right now.</p>
              ) : orders.value.recent.length === 0 ? (
                <p className="customer-kpi-note">
                  You have not placed an order yet. <Link to="/customer/marketplace">Browse the marketplace</Link> to get started.
                </p>
              ) : (
                <ul className="customer-recent-list">
                  {orders.value.recent.map((order) => (
                    <li key={order.id}>
                      <div>
                        <strong>#{order.id.slice(0, 8).toUpperCase()}</strong>
                        <small>{formatDateTime(order.created_at)}</small>
                      </div>
                      <div className="customer-recent-side">
                        <StatusBadge kind={STATUS_KIND[order.status] || 'neutral'}>
                          {STATUS_LABEL[order.status] || order.status}
                        </StatusBadge>
                        <strong>{formatPeso(orderTotal(order))}</strong>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </>
        )}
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
