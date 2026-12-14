
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../auth/useAuth.js';
import Alert from '../../components/Alert.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import InlineLoader from '../../components/InlineLoader.jsx';
import PageHero from '../../components/PageHero.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import './stock-history.css';
import {
  firstOf,
  listMyProductsForSelect,
  listMyStockMovements,
} from '../../lib/farmerData.js';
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
const PREVIEW_SIZE = 3;
const NO_ITEMS = [];

export default function StockHistoryPage() {
  const { profile } = useAuth();

  const [productId, setProductId] = useState('');
  const [movementType, setMovementType] = useState('');
  const [page, setPage] = useState(0);
  const [showHistoryModal, setShowHistoryModal] = useState(false);

  const productsLoad = useLoad(
    () => listMyProductsForSelect(profile.id),
    [profile.id],
  );

  const { data, loading, error, reload } = useLoad(
    () =>
      listMyStockMovements(profile.id, {
        productId,
        movementType,
        page,
        pageSize: PAGE_SIZE,
      }),
    [profile.id, productId, movementType, page],
  );

  const products = productsLoad.data || NO_ITEMS;
  const rows = data ? data.rows : NO_ITEMS;
  const count = data ? data.count : 0;
  const pageCount = Math.max(1, Math.ceil(count / PAGE_SIZE));
  const previewRows = rows.slice(0, PREVIEW_SIZE);
  const filtered = Boolean(productId || movementType);

  useEffect(() => {
    if (!showHistoryModal) return undefined;

    const previousOverflow = document.body.style.overflow;

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setShowHistoryModal(false);
      }
    }

    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [showHistoryModal]);

  function changeProduct(value) {
    setProductId(value);
    setPage(0);
  }

  function changeType(value) {
    setMovementType(value);
    setPage(0);
  }

  function clearFilters() {
    setProductId('');
    setMovementType('');
    setPage(0);
  }

  function renderMovementRow(movement) {
    const product = firstOf(movement.products);
    const kind = movementKind(movement.quantity_change);

    return (
      <tr key={movement.id}>
        <th scope="row">{formatDateTime(movement.created_at)}</th>

        <td>
          <span className="stock-history-product">
            {product ? product.name : '—'}
          </span>
        </td>

        <td className="stock-history-movement-cell">
          <StatusBadge
            kind={kind}
            className="stock-history-movement-badge"
          >
            {movementLabel(movement.movement_type)}
          </StatusBadge>
        </td>

        <td className={`num change-${kind}`}>
          <strong>
            {formatSignedQuantity(
              movement.quantity_change,
              product ? product.unit : '',
            )}
          </strong>
        </td>

        <td>{movementReference(movement) || '—'}</td>

        <td className="stock-history-note">
          {movement.note || '—'}
        </td>
      </tr>
    );
  }

  return (
    <main className="stack-lg stock-history-page">
      <PageHero
        eyebrow="FARM INVENTORY LEDGER"
        title="Stock History"
        description="Track every recorded change in your farm inventory, from harvests and adjustments to orders and corrections."
        image="https://imagens-cdn.canalrural.com.br/2026/09/conab-participa-de-missao-tecnica-sobre-abastecimento-e-comercializacao-de-alime-1200x675.png"
        imageAlt="Agricultural produce organized in warehouse crates"
      >
        <Link
          className="btn btn-ghost stock-history-back"
          to="/farmer/inventory"
        >
          ← Back to Inventory
        </Link>
      </PageHero>

      <section className="stock-history-summary">
        <div className="stock-history-summary-icon" aria-hidden="true">
          ↕
        </div>

        <div>
          <span className="stock-history-summary-label">
            Total stock movements
          </span>
          <strong>{count.toLocaleString()}</strong>
          <p>Recorded inventory activity for your farm</p>
        </div>

        <span className="stock-history-readonly">READ ONLY</span>
      </section>

      {loading && !data && (
        <InlineLoader label="Loading stock history…" />
      )}

      {error && (
        <div className="stack">
          <Alert kind="error">{error}</Alert>
          <button type="button" className="btn btn-ghost" onClick={reload}>
            Try again
          </button>
        </div>
      )}

      {data && rows.length === 0 && (
        <section className="stock-history-empty">
          <EmptyState title="No stock movements yet">
            Stock movements will appear here after a harvest is recorded or
            stock is adjusted.
          </EmptyState>
        </section>
      )}

      {data && rows.length > 0 && (
        <section className="stock-history-records">
          <div className="stock-history-records-heading">
            <div>
              <p className="eyebrow">LATEST ACTIVITY</p>
              <h2>Recent Stock Movements</h2>
              <p>Here are your three most recent stock movement records.</p>
            </div>

            <span className="stock-history-record-count">
              {count.toLocaleString()} total
            </span>
          </div>

          <div className="stock-history-preview-list">
            {previewRows.map((movement) => {
              const product = firstOf(movement.products);
              const kind = movementKind(movement.quantity_change);

              return (
                <article
                  className="stock-history-preview-item"
                  key={movement.id}
                >
                  <div
                    className={`stock-history-preview-indicator ${kind}`}
                  />

                  <div className="stock-history-preview-main">
                    <strong>
                      {product ? product.name : 'Unknown product'}
                    </strong>
                    <span>{formatDateTime(movement.created_at)}</span>
                  </div>

                  <div className="stock-history-preview-type">
                    <StatusBadge
                      kind={kind}
                      className="stock-history-movement-badge"
                    >
                      {movementLabel(movement.movement_type)}
                    </StatusBadge>
                  </div>

                  <strong
                    className={`stock-history-preview-quantity change-${kind}`}
                  >
                    {formatSignedQuantity(
                      movement.quantity_change,
                      product ? product.unit : '',
                    )}
                  </strong>
                </article>
              );
            })}
          </div>

          <div className="stock-history-see-more">
            <p>
              Need to check an older record or view its reference and notes?
            </p>

            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setShowHistoryModal(true)}
            >
              See More Records
              <span aria-hidden="true"> →</span>
            </button>
          </div>
        </section>
      )}

      {showHistoryModal && (
        <div
          className="stock-history-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setShowHistoryModal(false);
            }
          }}
        >
          <section
            className="stock-history-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="stock-history-modal-title"
          >
            <header className="stock-history-modal-header">
              <div>
                <p className="eyebrow">FARMER INVENTORY LEDGER</p>
                <h2 id="stock-history-modal-title">
                  Complete Stock History
                </h2>
                <p>
                  View all recorded stock movements, references, and notes.
                </p>
              </div>

              <button
                type="button"
                className="stock-history-modal-close"
                aria-label="Close stock history"
                onClick={() => setShowHistoryModal(false)}
              >
                ×
              </button>
            </header>

            <div className="stock-history-modal-body">
              <section className="stock-history-modal-filters">
                <div className="stock-history-modal-filter-heading">
                  <div>
                    <h3>Filter Records</h3>
                    <p>Choose a product or movement type.</p>
                  </div>

                  {filtered && (
                    <button
                      type="button"
                      className="stock-history-clear"
                      onClick={clearFilters}
                    >
                      Clear filters
                    </button>
                  )}
                </div>

                <div className="stock-history-filters">
                  <div className="field">
                    <label htmlFor="history-product">Product</label>
                    <select
                      id="history-product"
                      value={productId}
                      onChange={(event) => changeProduct(event.target.value)}
                    >
                      <option value="">All products</option>
                      {products.map((product) => (
                        <option key={product.id} value={product.id}>
                          {product.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="field">
                    <label htmlFor="history-type">Movement Type</label>
                    <select
                      id="history-type"
                      value={movementType}
                      onChange={(event) => changeType(event.target.value)}
                    >
                      <option value="">All movement types</option>
                      {MOVEMENT_TYPES.map((type) => (
                        <option key={type} value={type}>
                          {MOVEMENT_LABELS[type]}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </section>

              {loading && !data && (
                <InlineLoader label="Loading stock history…" />
              )}

              {error && (
                <div className="stack">
                  <Alert kind="error">{error}</Alert>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={reload}
                  >
                    Try again
                  </button>
                </div>
              )}

              {data && rows.length === 0 && (
                <EmptyState title="No movements match your filters">
                  Try choosing a different product or movement type.
                </EmptyState>
              )}

              {data && rows.length > 0 && (
                <>
                  <div className="stock-history-modal-result-heading">
                    <strong>Movement Records</strong>
                    <span>
                      {count.toLocaleString()} result
                      {count === 1 ? '' : 's'}
                    </span>
                  </div>

                  <div className="stock-history-table-wrap">
                    <table className="data-table stock-history-table">
                      <thead>
                        <tr>
                          <th scope="col">Date &amp; Time</th>
                          <th scope="col">Product</th>
                          <th scope="col">Movement Type</th>
                          <th scope="col" className="num">Change</th>
                          <th scope="col">Reference</th>
                          <th scope="col">Note</th>
                        </tr>
                      </thead>

                      <tbody>{rows.map(renderMovementRow)}</tbody>
                    </table>
                  </div>

                  <footer className="stock-history-pagination">
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() =>
                        setPage((current) => Math.max(0, current - 1))
                      }
                      disabled={page === 0 || loading}
                    >
                      ← Newer
                    </button>

                    <span>
                      Page <strong>{page + 1}</strong> of{' '}
                      <strong>{pageCount}</strong>
                      <small>
                        {count.toLocaleString()} movement
                        {count === 1 ? '' : 's'}
                      </small>
                    </span>

                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => setPage((current) => current + 1)}
                      disabled={page + 1 >= pageCount || loading}
                    >
                      Older →
                    </button>
                  </footer>
                </>
              )}

              <p className="stock-history-footnote">
                The current stock balance is available on the Inventory page.
                This ledger is read-only.
              </p>
            </div>

            <footer className="stock-history-modal-footer">
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setShowHistoryModal(false)}
              >
                Close
              </button>
            </footer>
          </section>
        </div>
      )}
    </main>
  );
}
