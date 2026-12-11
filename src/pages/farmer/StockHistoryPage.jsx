import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../auth/useAuth.js';
import Alert from '../../components/Alert.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import InlineLoader from '../../components/InlineLoader.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { firstOf, listMyProductsForSelect, listMyStockMovements } from '../../lib/farmerData.js';
import { formatDateTime } from '../../lib/format.js';
import {
  MOVEMENT_LABELS,
  MOVEMENT_TYPES,
  formatSignedQuantity,
  movementKind,
  movementLabel,
  movementReference,
} from '../../lib/stock.js';
import { useLoad } from '../../lib/useLoad.js';

const PAGE_SIZE = 25;
const NO_ITEMS = [];

// The farmer's stock movement history (read-only), newest first, with filters and pages.
// The history is a ledger written by the database, so there is nothing to edit or delete here.
export default function StockHistoryPage() {
  const { profile } = useAuth();
  const [productId, setProductId] = useState('');
  const [movementType, setMovementType] = useState('');
  const [page, setPage] = useState(0);

  const productsLoad = useLoad(() => listMyProductsForSelect(profile.id), [profile.id]);
  const { data, loading, error, reload } = useLoad(
    () => listMyStockMovements(profile.id, { productId, movementType, page, pageSize: PAGE_SIZE }),
    [profile.id, productId, movementType, page],
  );

  const products = productsLoad.data || NO_ITEMS;
  const rows = data ? data.rows : NO_ITEMS;
  const count = data ? data.count : 0;
  const pageCount = Math.max(1, Math.ceil(count / PAGE_SIZE));
  const filtered = Boolean(productId || movementType);

  function changeProduct(value) {
    setProductId(value);
    setPage(0);
  }
  function changeType(value) {
    setMovementType(value);
    setPage(0);
  }

  return (
    <div className="stack-lg">
      <div className="page-header">
        <div>
          <p className="eyebrow">Farmer</p>
          <h1 className="h1">Stock history</h1>
        </div>
        <Link className="btn btn-ghost" to="/farmer/inventory">
          Back to inventory
        </Link>
      </div>

      <p className="muted">
        Every change to your stock is written here by the database: harvests, corrections, voids, orders and manual
        adjustments. The list is read-only.
      </p>

      <div className="toolbar toolbar-two" role="search">
        <div className="field">
          <label htmlFor="history-product">Product</label>
          <select id="history-product" value={productId} onChange={(event) => changeProduct(event.target.value)}>
            <option value="">All products</option>
            {products.map((product) => (
              <option key={product.id} value={product.id}>
                {product.name}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="history-type">Movement type</label>
          <select id="history-type" value={movementType} onChange={(event) => changeType(event.target.value)}>
            <option value="">All types</option>
            {MOVEMENT_TYPES.map((type) => (
              <option key={type} value={type}>
                {MOVEMENT_LABELS[type]}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading && !data && <InlineLoader label="Loading stock history…" />}

      {error && (
        <div className="stack">
          <Alert kind="error">{error}</Alert>
          <button type="button" className="btn btn-ghost" onClick={reload}>
            Try again
          </button>
        </div>
      )}

      {data && rows.length === 0 && (
        <EmptyState title={filtered ? 'No movements match your filters' : 'No stock movements yet'}>
          {filtered
            ? 'Choose different filters to see more.'
            : 'Movements appear here after you record a harvest or adjust stock.'}
        </EmptyState>
      )}

      {data && rows.length > 0 && (
        <>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Date and time</th>
                  <th scope="col">Product</th>
                  <th scope="col">Type</th>
                  <th scope="col" className="num">
                    Change
                  </th>
                  <th scope="col">Reference</th>
                  <th scope="col">Note</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((movement) => {
                  const product = firstOf(movement.products);
                  const kind = movementKind(movement.quantity_change);
                  return (
                    <tr key={movement.id}>
                      <th scope="row">{formatDateTime(movement.created_at)}</th>
                      <td>{product ? product.name : '—'}</td>
                      <td>
                        <StatusBadge kind={kind}>{movementLabel(movement.movement_type)}</StatusBadge>
                      </td>
                      <td className={`num change-${kind}`}>
                        {formatSignedQuantity(movement.quantity_change, product ? product.unit : '')}
                      </td>
                      <td>{movementReference(movement) || '—'}</td>
                      <td>{movement.note || '—'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="pager">
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setPage((current) => Math.max(0, current - 1))}
              disabled={page === 0 || loading}
            >
              Newer
            </button>
            <span className="muted">
              Page {page + 1} of {pageCount} ({count} movement{count === 1 ? '' : 's'})
            </span>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setPage((current) => current + 1)}
              disabled={page + 1 >= pageCount || loading}
            >
              Older
            </button>
          </div>
          <p className="field-hint">
            The stock left after each movement is not shown, because it cannot be worked out reliably from a filtered,
            paged list. The current stock is on the Inventory page.
          </p>
        </>
      )}
    </div>
  );
}
