import { Link } from 'react-router-dom';
import { useAuth } from '../../auth/useAuth.js';
import Alert from '../../components/Alert.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import InlineLoader from '../../components/InlineLoader.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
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

const RECENT_COUNT = 5;

// The farmer's dashboard. Every number comes from the database; nothing is hardcoded.
export default function FarmerDashboard() {
  const { profile } = useAuth();

  const { data, loading, error, reload } = useLoad(
    async () => {
      const [products, inventory, harvests, movements] = await Promise.all([
        listMyProductsForSelect(profile.id),
        listMyInventory(profile.id),
        listMyHarvests(profile.id, RECENT_COUNT),
        listMyStockMovements(profile.id, { page: 0, pageSize: RECENT_COUNT }),
      ]);
      return { products, inventory: normalizeInventoryRows(inventory), harvests, movements: movements.rows };
    },
    [profile.id],
  );

  const inventory = data ? data.inventory : [];
  const counts = countByStatus(inventory);
  const stockByUnit = summarizeStockByUnit(inventory);
  const needAttention = inventory.filter((row) => row.status === 'out' || row.status === 'low').slice(0, RECENT_COUNT);

  return (
    <div className="stack-lg">
      <div className="page-header">
        <div>
          <p className="eyebrow">Farmer dashboard</p>
          <h1 className="h1">Welcome, {profile.full_name}</h1>
        </div>
        <div className="row-actions">
          <Link className="btn btn-primary" to="/farmer/harvests/new">
            Record harvest
          </Link>
          <Link className="btn btn-ghost" to="/farmer/products/new">
            Add product
          </Link>
        </div>
      </div>

      {loading && !data && <InlineLoader label="Loading your dashboard…" />}

      {error && (
        <div className="stack">
          <Alert kind="error">{error}</Alert>
          <button type="button" className="btn btn-ghost" onClick={reload}>
            Try again
          </button>
        </div>
      )}

      {data && data.products.length === 0 && (
        <EmptyState
          title="Welcome! Start by adding a product"
          action={
            <Link className="btn btn-primary" to="/farmer/products/new">
              Add product
            </Link>
          }
        >
          After that, record a harvest to add stock and let customers find your product.
        </EmptyState>
      )}

      {data && data.products.length > 0 && (
        <>
          <div className="kpi-grid">
            <Link className="kpi-card" to="/farmer/products">
              <span className="kpi-label">Products</span>
              <span className="kpi-value">{data.products.length}</span>
              <span className="kpi-note">Manage products</span>
            </Link>
            <Link className="kpi-card" to="/farmer/inventory">
              <span className="kpi-label">Low stock</span>
              <span className="kpi-value">{counts.low}</span>
              <span className="kpi-note">At or below the threshold</span>
            </Link>
            <Link className="kpi-card" to="/farmer/inventory">
              <span className="kpi-label">Out of stock</span>
              <span className="kpi-value">{counts.out}</span>
              <span className="kpi-note">Nothing available</span>
            </Link>
          </div>

          <section className="card stack" aria-labelledby="stock-by-unit">
            <h2 id="stock-by-unit" className="h3">
              Stock on hand
            </h2>
            <p className="muted">Totals are kept separate for each unit, because kilograms and pieces cannot be added.</p>
            {stockByUnit.length === 0 ? (
              <p className="muted">No stock records yet.</p>
            ) : (
              <ul className="plain-list unit-totals">
                {stockByUnit.map((entry) => (
                  <li key={entry.unit}>
                    <strong>{formatQuantity(entry.total, entry.unit)}</strong>{' '}
                    <span className="muted">
                      across {entry.products} product{entry.products === 1 ? '' : 's'}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <div className="dashboard-columns">
            <section className="card stack" aria-labelledby="attention">
              <h2 id="attention" className="h3">
                Needs attention
              </h2>
              {needAttention.length === 0 ? (
                <p className="muted">All your products have enough stock.</p>
              ) : (
                <ul className="plain-list compact-list">
                  {needAttention.map((row) => (
                    <li key={row.productId}>
                      <span>
                        <strong>{row.name}</strong>: {formatQuantity(row.quantity, row.unit)}
                      </span>
                      <StatusBadge kind={STOCK_STATUS_KINDS[row.status]}>{STOCK_STATUS_LABELS[row.status]}</StatusBadge>
                    </li>
                  ))}
                </ul>
              )}
              <Link to="/farmer/inventory">Open inventory</Link>
            </section>

            <section className="card stack" aria-labelledby="recent-harvests">
              <h2 id="recent-harvests" className="h3">
                Recent harvests
              </h2>
              {data.harvests.length === 0 ? (
                <p className="muted">No harvests recorded yet.</p>
              ) : (
                <ul className="plain-list compact-list">
                  {data.harvests.map((harvest) => {
                    const product = firstOf(harvest.products);
                    const isActive = harvest.status === 'active';
                    return (
                      <li key={harvest.id}>
                        <span>
                          <strong>{product ? product.name : 'Product'}</strong>:{' '}
                          {formatQuantity(harvest.quantity, product ? product.unit : '')}
                          <span className="muted"> on {formatDate(harvest.harvest_date)}</span>
                        </span>
                        <StatusBadge kind={isActive ? 'success' : 'danger'}>{isActive ? 'Active' : 'Voided'}</StatusBadge>
                      </li>
                    );
                  })}
                </ul>
              )}
              <Link to="/farmer/harvests">Open harvests</Link>
            </section>

            <section className="card stack" aria-labelledby="recent-movements">
              <h2 id="recent-movements" className="h3">
                Recent stock movements
              </h2>
              {data.movements.length === 0 ? (
                <p className="muted">No stock movements yet.</p>
              ) : (
                <ul className="plain-list compact-list">
                  {data.movements.map((movement) => {
                    const product = firstOf(movement.products);
                    return (
                      <li key={movement.id}>
                        <span>
                          <strong>{product ? product.name : 'Product'}</strong>
                          <span className="muted">
                            {' '}
                            {movementLabel(movement.movement_type)}, {formatDateTime(movement.created_at)}
                          </span>
                        </span>
                        <StatusBadge kind={movementKind(movement.quantity_change)}>
                          {formatSignedQuantity(movement.quantity_change, product ? product.unit : '')}
                        </StatusBadge>
                      </li>
                    );
                  })}
                </ul>
              )}
              <Link to="/farmer/stock-history">Open stock history</Link>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
