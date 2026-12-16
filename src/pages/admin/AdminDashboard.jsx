
import { Link } from 'react-router-dom';
import { useAuth } from '../../auth/useAuth.js';
import Alert from '../../components/Alert.jsx';
import InlineLoader from '../../components/InlineLoader.jsx';
import PageHero from '../../components/PageHero.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { DASHBOARD_ORDER_LIMIT, loadAdminDashboard } from '../../lib/dashboardData.js';
import { orderTotal } from '../../lib/dashboardStats.js';
import { formatDateTime, formatPeso } from '../../lib/format.js';
import { useLoad } from '../../lib/useLoad.js';
import './admin-dashboard.css';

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

// One figure. "result" is { ok, value } or { ok: false, error } from loadAdminDashboard.
function Kpi({ label, result, pick = (value) => value, format = (value) => value, hint }) {
  const ok = result?.ok;

  return (
    <div className="admin-kpi-card">
      <span className="admin-kpi-label">{label}</span>
      <strong className="admin-kpi-value">{ok ? format(pick(result.value)) : '—'}</strong>
      {!ok && <span className="admin-kpi-hint">Not available</span>}
      {ok && hint && <span className="admin-kpi-hint">{hint}</span>}
    </div>
  );
}

export default function AdminDashboard() {
  const { profile } = useAuth();

  const adminName = profile?.full_name || 'Administrator';

  const { data, loading, error, reload } = useLoad(() => loadAdminDashboard(), []);

  const failedCount = data
    ? Object.values(data).filter((result) => !result.ok).length
    : 0;
  const orders = data?.orders;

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

        <section className="admin-kpi-section" aria-labelledby="admin-kpi-title">
          <div className="admin-section-heading">
            <div>
              <p className="admin-eyebrow">
                <span className="admin-heading-line" />
                LIVE OVERVIEW
              </p>
              <h2 id="admin-kpi-title">Platform summary</h2>
              <p className="admin-section-description">
                Figures are read from the database each time this page opens.
              </p>
            </div>

            <button
              type="button"
              className="admin-kpi-refresh"
              onClick={reload}
              disabled={loading}
            >
              {loading ? 'Refreshing…' : '↻ Refresh'}
            </button>
          </div>

          {error && <Alert kind="error">{error}</Alert>}
          {loading && !data && <InlineLoader label="Loading platform summary…" />}

          {data && (
            <>
              {failedCount > 0 && (
                <Alert kind="error">
                  {failedCount === 1
                    ? 'One figure could not be loaded and is shown as "Not available".'
                    : `${failedCount} figures could not be loaded and are shown as "Not available".`}{' '}
                  Use Refresh to try again.
                </Alert>
              )}

              <h3 className="admin-kpi-group">Accounts</h3>
              <div className="admin-kpi-grid">
                <Kpi label="Active farmers" result={data.farmers} />
                <Kpi label="Active customers" result={data.customers} />
                <Kpi label="Deactivated accounts" result={data.deactivated} />
              </div>

              <h3 className="admin-kpi-group">Orders (Cash on Delivery)</h3>
              <div className="admin-kpi-grid">
                <Kpi label="All orders" result={orders} pick={(v) => v.summary.total} />
                <Kpi label="Pending" result={orders} pick={(v) => v.summary.pending} />
                <Kpi label="In progress" result={orders} pick={(v) => v.summary.inProgress} hint="Confirmed, preparing or out for delivery" />
                <Kpi label="Completed" result={orders} pick={(v) => v.summary.completed} />
                <Kpi label="Cancelled" result={orders} pick={(v) => v.summary.cancelled} />
                <Kpi label="COD recorded as paid" result={orders} pick={(v) => v.summary.paidTotal} format={formatPeso} hint="Orders the farmer marked as paid" />
              </div>
              {orders?.ok && orders.value.limited && (
                <p className="admin-kpi-note">
                  Order figures use the latest {DASHBOARD_ORDER_LIMIT} orders only.
                </p>
              )}

              <h3 className="admin-kpi-group">Products and stock</h3>
              <div className="admin-kpi-grid">
                <Kpi label="Products" result={data.products} />
                <Kpi label="Listed in marketplace" result={data.listedProducts} />
                <Kpi label="Low stock" result={data.inventory} pick={(v) => v.low} />
                <Kpi label="Out of stock" result={data.inventory} pick={(v) => v.out} />
                <Kpi label="Harvest records" result={data.harvests} />
              </div>

              <h3 className="admin-kpi-group">Delivery setup</h3>
              <div className="admin-kpi-grid">
                <Kpi label="Active delivery zones" result={data.zones} />
                <Kpi label="Active shipping rates" result={data.rates} />
              </div>

              <div className="admin-recent-card">
                <div className="admin-recent-head">
                  <h3>Recent orders</h3>
                  <Link to="/admin/orders">View all orders →</Link>
                </div>

                {!orders?.ok ? (
                  <p className="admin-kpi-note">Recent orders are not available right now.</p>
                ) : orders.value.recent.length === 0 ? (
                  <p className="admin-kpi-note">No orders have been placed yet.</p>
                ) : (
                  <ul className="admin-recent-list">
                    {orders.value.recent.map((order) => (
                      <li key={order.id}>
                        <div>
                          <strong>#{order.id.slice(0, 8).toUpperCase()}</strong>
                          <span>
                            {order.customerName} → {order.farmName}
                          </span>
                          <small>{formatDateTime(order.created_at)}</small>
                        </div>
                        <div className="admin-recent-side">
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
