
import { Link } from 'react-router-dom';
import { useAuth } from '../../auth/useAuth.js';
import Alert from '../../components/Alert.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import InlineLoader from '../../components/InlineLoader.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import PageHero from '../../components/PageHero.jsx';
import {
  firstOf,
  listMyHarvests,
  listMyInventory,
  listMyProductsForSelect,
  listMyStockMovements,
} from '../../lib/farmerData.js';
import { formatDate, formatDateTime, formatQuantity } from '../../lib/format.js';
import {
  STOCK_STATUS_KINDS,
  STOCK_STATUS_LABELS,
  countByStatus,
  formatSignedQuantity,
  movementKind,
  movementLabel,
  normalizeInventoryRows,
  summarizeStockByUnit,
} from '../../lib/stock.js';
import { useLoad } from '../../lib/useLoad.js';
import './farmer-dashboard.css';

const RECENT_COUNT = 5;

export default function FarmerDashboard() {
  const { profile } = useAuth();

  const { data, loading, error, reload } = useLoad(
    async () => {
      const [products, inventory, harvests, movements] = await Promise.all([
        listMyProductsForSelect(profile.id),
        listMyInventory(profile.id),
        listMyHarvests(profile.id, RECENT_COUNT),
        listMyStockMovements(profile.id, {
          page: 0,
          pageSize: RECENT_COUNT,
        }),
      ]);

      return {
        products,
        inventory: normalizeInventoryRows(inventory),
        harvests,
        movements: movements.rows,
      };
    },
    [profile.id],
  );

  const inventory = data ? data.inventory : [];
  const counts = countByStatus(inventory);
  const stockByUnit = summarizeStockByUnit(inventory);

  const needAttention = inventory
    .filter((row) => row.status === 'out' || row.status === 'low')
    .slice(0, RECENT_COUNT);

  return (
    <main className="farmer-dashboard">

      {/* FARMER DASHBOARD HERO BANNER */}
      <PageHero
        eyebrow="AGRIHUB FARMER CENTER"
        title={`Welcome back, ${profile.full_name}`}
        description="Manage your harvest, products, inventory, and farm activities."
        image="https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1800&q=85"
        imageAlt="Green agricultural fields under a beautiful morning sky"
      />

      {/* QUICK ACTIONS */}
      <section className="farmer-quick-actions">
        <Link className="farmer-action-primary" to="/farmer/harvests/new">
          <span>＋</span>
          Record harvest
        </Link>

        <Link className="farmer-action-secondary" to="/farmer/products/new">
          <span>＋</span>
          Add product
        </Link>

        <Link className="farmer-action-secondary" to="/farmer/orders">
          <span>📦</span>
          Orders
        </Link>

        <Link className="farmer-action-secondary" to="/farmer/location">
          <span>📍</span>
          Farm location
        </Link>
      </section>

      {/* LOADING */}
      {loading && !data && (
        <div className="farmer-state-card">
          <InlineLoader label="Loading your farmer dashboard…" />
        </div>
      )}

      {/* ERROR */}
      {error && (
        <section className="farmer-error-section">
          <Alert kind="error">{error}</Alert>

          <button
            type="button"
            className="farmer-retry-button"
            onClick={reload}
          >
            Try again
          </button>
        </section>
      )}

      {/* EMPTY PRODUCTS */}
      {data && data.products.length === 0 && (
        <section className="farmer-empty-section">
          <EmptyState
            title="Welcome! Start by adding a product"
            action={
              <Link
                className="farmer-action-primary"
                to="/farmer/products/new"
              >
                Add product
              </Link>
            }
          >
            After that, record a harvest to add stock and let customers
            find your product.
          </EmptyState>
        </section>
      )}

      {/* DASHBOARD CONTENT */}
      {data && data.products.length > 0 && (
        <>
          {/* OVERVIEW */}
          <section className="farmer-overview-section">
            <div className="farmer-section-heading">
              <div>
                <p className="farmer-eyebrow">YOUR FARM OVERVIEW</p>
                <h2>Inventory summary</h2>
              </div>
              <Link to="/farmer/inventory">
                View inventory →
              </Link>
            </div>

            <div className="farmer-kpi-grid">
              <Link className="farmer-kpi-card" to="/farmer/products">
                <div className="farmer-kpi-top">
                  <span>Products</span>
                  <span className="farmer-kpi-icon">🌾</span>
                </div>
                <strong>{data.products.length}</strong>
                <small>Manage your products</small>
              </Link>

              <Link className="farmer-kpi-card farmer-kpi-warning" to="/farmer/inventory">
                <div className="farmer-kpi-top">
                  <span>Low stock</span>
                  <span className="farmer-kpi-icon">⚠️</span>
                </div>
                <strong>{counts.low}</strong>
                <small>At or below the threshold</small>
              </Link>

              <Link className="farmer-kpi-card farmer-kpi-danger" to="/farmer/inventory">
                <div className="farmer-kpi-top">
                  <span>Out of stock</span>
                  <span className="farmer-kpi-icon">📭</span>
                </div>
                <strong>{counts.out}</strong>
                <small>Nothing available</small>
              </Link>
            </div>
          </section>

          {/* STOCK ON HAND */}
          <section className="farmer-panel farmer-stock-panel">
            <div className="farmer-panel-heading">
              <div>
                <p className="farmer-eyebrow">CURRENT INVENTORY</p>
                <h2>Stock on hand</h2>
              </div>
              <span className="farmer-panel-icon">📊</span>
            </div>

            <p className="farmer-panel-description">
              Stock totals are separated by unit. Kilograms and pieces
              are not combined.
            </p>

            {stockByUnit.length === 0 ? (
              <p className="farmer-muted">No stock records yet.</p>
            ) : (
              <ul className="farmer-stock-list">
                {stockByUnit.map((entry) => (
                  <li key={entry.unit}>
                    <div>
                      <strong>
                        {formatQuantity(entry.total, entry.unit)}
                      </strong>
                      <span>
                        Across {entry.products} product
                        {entry.products === 1 ? '' : 's'}
                      </span>
                    </div>
                    <span className="farmer-stock-indicator">●</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* ACTIVITY COLUMNS */}
          <section className="farmer-activity-section">
            <div className="farmer-section-heading">
              <div>
                <p className="farmer-eyebrow">FARM ACTIVITY</p>
                <h2>Recent updates</h2>
              </div>
            </div>

            <div className="farmer-activity-grid">

              {/* NEEDS ATTENTION */}
              <article className="farmer-panel farmer-activity-card">
                <div className="farmer-panel-heading">
                  <div>
                    <h3>Needs attention</h3>
                    <p>Products that need restocking</p>
                  </div>
                  <span className="farmer-panel-icon">⚠️</span>
                </div>

                {needAttention.length === 0 ? (
                  <p className="farmer-muted">
                    All your products have enough stock.
                  </p>
                ) : (
                  <ul className="farmer-activity-list">
                    {needAttention.map((row) => (
                      <li key={row.productId}>
                        <div className="farmer-activity-item-copy">
                          <strong>{row.name}</strong>
                          <span>
                            {formatQuantity(row.quantity, row.unit)}
                          </span>
                        </div>

                        <StatusBadge
                          kind={STOCK_STATUS_KINDS[row.status]}
                        >
                          {STOCK_STATUS_LABELS[row.status]}
                        </StatusBadge>
                      </li>
                    ))}
                  </ul>
                )}

                <Link className="farmer-panel-link" to="/farmer/inventory">
                  Open inventory →
                </Link>
              </article>

              {/* RECENT HARVESTS */}
              <article className="farmer-panel farmer-activity-card">
                <div className="farmer-panel-heading">
                  <div>
                    <h3>Recent harvests</h3>
                    <p>Your latest harvest records</p>
                  </div>
                  <span className="farmer-panel-icon">🌾</span>
                </div>

                {data.harvests.length === 0 ? (
                  <p className="farmer-muted">
                    No harvests recorded yet.
                  </p>
                ) : (
                  <ul className="farmer-activity-list">
                    {data.harvests.map((harvest) => {
                      const product = firstOf(harvest.products);
                      const isActive = harvest.status === 'active';

                      return (
                        <li key={harvest.id}>
                          <div className="farmer-activity-item-copy">
                            <strong>
                              {product ? product.name : 'Product'}
                            </strong>
                            <span>
                              {formatQuantity(
                                harvest.quantity,
                                product ? product.unit : '',
                              )}
                              {' · '}
                              {formatDate(harvest.harvest_date)}
                            </span>
                          </div>

                          <StatusBadge
                            kind={isActive ? 'success' : 'danger'}
                          >
                            {isActive ? 'Active' : 'Voided'}
                          </StatusBadge>
                        </li>
                      );
                    })}
                  </ul>
                )}

                <Link className="farmer-panel-link" to="/farmer/harvests">
                  Open harvests →
                </Link>
              </article>

              {/* STOCK MOVEMENTS */}
              <article className="farmer-panel farmer-activity-card farmer-movements-card">
                <div className="farmer-panel-heading">
                  <div>
                    <h3>Recent stock movements</h3>
                    <p>Latest inventory changes</p>
                  </div>
                  <span className="farmer-panel-icon">📈</span>
                </div>

                {data.movements.length === 0 ? (
                  <p className="farmer-muted">
                    No stock movements yet.
                  </p>
                ) : (
                  <ul className="farmer-activity-list">
                    {data.movements.map((movement) => {
                      const product = firstOf(movement.products);

                      return (
                        <li key={movement.id}>
                          <div className="farmer-activity-item-copy">
                            <strong>
                              {product ? product.name : 'Product'}
                            </strong>
                            <span>
                              {movementLabel(movement.movement_type)}
                              {' · '}
                              {formatDateTime(movement.created_at)}
                            </span>
                          </div>

                          <StatusBadge
                            kind={movementKind(movement.quantity_change)}
                          >
                            {formatSignedQuantity(
                              movement.quantity_change,
                              product ? product.unit : '',
                            )}
                          </StatusBadge>
                        </li>
                      );
                    })}
                  </ul>
                )}

                <Link
                  className="farmer-panel-link"
                  to="/farmer/stock-history"
                >
                  Open stock history →
                </Link>
              </article>

            </div>
          </section>
        </>
      )}

      <footer className="farmer-dashboard-footer">
        <span>AGRIHUB</span>
        <p>Growing smarter. Harvesting better.</p>
      </footer>

    </main>
  );
}
