
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../auth/useAuth.js';
import AdjustStockDialog from '../../components/AdjustStockDialog.jsx';
import Alert from '../../components/Alert.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import InlineLoader from '../../components/InlineLoader.jsx';
import PageHero from '../../components/PageHero.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { friendlyDbError } from '../../lib/dbErrors.js';
import { listMyInventory, updateLowStockThreshold } from '../../lib/farmerData.js';
import { formatDateTime, formatQuantity } from '../../lib/format.js';
import {
  STOCK_STATUS_KINDS,
  STOCK_STATUS_LABELS,
  countByStatus,
  normalizeInventoryRows,
} from '../../lib/stock.js';
import { useLoad } from '../../lib/useLoad.js';
import { toThresholdPayload, validateThreshold } from '../../lib/validators.js';
import './inventory-page.css';

export default function InventoryPage() {
  const { profile } = useAuth();
  const [message, setMessage] = useState(null);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState('');
  const [adjusting, setAdjusting] = useState(null);

  const { data, loading, error, reload } = useLoad(
    () => listMyInventory(profile.id),
    [profile.id],
  );

  const rows = useMemo(() => normalizeInventoryRows(data), [data]);
  const counts = useMemo(() => countByStatus(rows), [rows]);
  const categories = useMemo(
    () => [...new Set(rows.map((row) => row.category).filter(Boolean))].sort(),
    [rows],
  );

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();

    return rows.filter((row) => {
      if (term && !row.name.toLowerCase().includes(term)) return false;
      if (category && row.category !== category) return false;
      if (status && row.status !== status) return false;
      return true;
    });
  }, [rows, search, category, status]);

  const hasFilters = Boolean(search || category || status);

  function clearFilters() {
    setSearch('');
    setCategory('');
    setStatus('');
  }

  function handleAdjusted(text) {
    setAdjusting(null);
    setMessage({ kind: 'success', text });
    reload();
  }

  return (
    <main className="farmer-inventory-page">
      <PageHero
        eyebrow="FARM MANAGEMENT"
        title="My Inventory"
        description="Monitor your available stock, manage low-stock alerts, and keep your product quantities up to date."
        image="https://www.luisapantaleo.it/cdn/shop/files/orticultura_carosello_1.jpg?v=1772124004&width=3840"
        imageAlt="Agricultural produce stored in crates inside a warehouse"
      >
        <Link
          className="inventory-button inventory-button-secondary"
          to="/farmer/stock-history"
        >
          <span aria-hidden="true">↗</span>
          Stock history
        </Link>

        <button
          type="button"
          className="inventory-button inventory-button-primary"
          onClick={() => setAdjusting({ productId: '' })}
          disabled={rows.length === 0}
        >
          <span aria-hidden="true">＋</span>
          Adjust stock
        </button>
      </PageHero>

      {message && (
        <div className="inventory-message">
          <Alert kind={message.kind}>{message.text}</Alert>
        </div>
      )}

      {loading && !data && <InlineLoader label="Loading your inventory…" />}

      {error && (
        <div className="inventory-error">
          <Alert kind="error">{error}</Alert>
          <button
            type="button"
            className="inventory-button inventory-button-secondary"
            onClick={reload}
          >
            Try again
          </button>
        </div>
      )}

      {data && rows.length === 0 && (
        <section className="inventory-empty-panel">
          <EmptyState
            title="No inventory yet"
            action={
              <Link
                className="inventory-button inventory-button-primary"
                to="/farmer/products/new"
              >
                Add product
              </Link>
            }
          >
            Every product you add gets an inventory record automatically, starting at 0.
          </EmptyState>
        </section>
      )}

      {data && rows.length > 0 && (
        <>
          <section className="inventory-summary" aria-label="Inventory summary">
            <article className="inventory-summary-card inventory-summary-total">
              <div className="inventory-summary-top">
                <span className="inventory-summary-label">Total products</span>
                <span className="inventory-summary-icon" aria-hidden="true">▦</span>
              </div>
              <strong className="inventory-summary-value">{rows.length}</strong>
              <span className="inventory-summary-note">Products in your inventory</span>
            </article>

            <article className="inventory-summary-card inventory-summary-out">
              <div className="inventory-summary-top">
                <span className="inventory-summary-label">Out of stock</span>
                <span className="inventory-summary-icon" aria-hidden="true">!</span>
              </div>
              <strong className="inventory-summary-value">{counts.out}</strong>
              <span className="inventory-summary-note">No available quantity</span>
            </article>

            <article className="inventory-summary-card inventory-summary-low">
              <div className="inventory-summary-top">
                <span className="inventory-summary-label">Low stock</span>
                <span className="inventory-summary-icon" aria-hidden="true">⌁</span>
              </div>
              <strong className="inventory-summary-value">{counts.low}</strong>
              <span className="inventory-summary-note">Needs your attention</span>
            </article>

            <article className="inventory-summary-card inventory-summary-ok">
              <div className="inventory-summary-top">
                <span className="inventory-summary-label">In stock</span>
                <span className="inventory-summary-icon" aria-hidden="true">✓</span>
              </div>
              <strong className="inventory-summary-value">{counts.ok}</strong>
              <span className="inventory-summary-note">Stock is at a healthy level</span>
            </article>
          </section>

          <section className="inventory-stock-note">
            <span className="inventory-note-icon" aria-hidden="true">i</span>
            <p>
              Stock increases when you record a harvest and changes through
              harvests, orders, and manual adjustments.
            </p>
          </section>

          <section className="inventory-workspace">
            <div className="inventory-workspace-heading">
              <div>
                <p className="inventory-section-kicker">STOCK OVERVIEW</p>
                <h2>Inventory records</h2>
                <p>Search and filter your products to manage each stock level.</p>
              </div>
              <span className="inventory-record-count">
                Showing <strong>{visible.length}</strong> of {rows.length}
              </span>
            </div>

            <div className="inventory-toolbar" role="search">
              <div className="inventory-search-field">
                <label htmlFor="inventory-search">Search product</label>
                <div className="inventory-input-wrap">
                  <span aria-hidden="true">⌕</span>
                  <input
                    id="inventory-search"
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search by product name..."
                  />
                </div>
              </div>

              <div className="inventory-filter-field">
                <label htmlFor="inventory-category">Category</label>
                <select
                  id="inventory-category"
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                >
                  <option value="">All categories</option>
                  {categories.map((name) => (
                    <option key={name} value={name}>{name}</option>
                  ))}
                </select>
              </div>

              <div className="inventory-filter-field">
                <label htmlFor="inventory-status">Stock status</label>
                <select
                  id="inventory-status"
                  value={status}
                  onChange={(event) => setStatus(event.target.value)}
                >
                  <option value="">All statuses</option>
                  <option value="out">Out of stock</option>
                  <option value="low">Low stock</option>
                  <option value="ok">In stock</option>
                </select>
              </div>

              {hasFilters && (
                <button
                  type="button"
                  className="inventory-clear-button"
                  onClick={clearFilters}
                >
                  Clear filters
                </button>
              )}
            </div>

            {visible.length === 0 ? (
              <div className="inventory-no-results">
                <EmptyState title="No products match your filters">
                  Try another search or clear the filters to see all products.
                </EmptyState>
                {hasFilters && (
                  <button
                    type="button"
                    className="inventory-button inventory-button-secondary"
                    onClick={clearFilters}
                  >
                    Clear filters
                  </button>
                )}
              </div>
            ) : (
              <div className="inventory-table-wrap">
                <table className="inventory-table">
                  <thead>
                    <tr>
                      <th scope="col">Product</th>
                      <th scope="col">Category</th>
                      <th scope="col" className="inventory-number-cell">Available</th>
                      <th scope="col">Low-stock threshold</th>
                      <th scope="col">Status</th>
                      <th scope="col">Last updated</th>
                      <th scope="col">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visible.map((row) => (
                      <tr key={row.productId}>
                        <th scope="row">
                          <span className="inventory-product-name">{row.name}</span>
                        </th>
                        <td>
                          <span className="inventory-category">{row.category || '—'}</span>
                        </td>
                        <td className="inventory-number-cell">
                          <strong className="inventory-quantity">
                            {formatQuantity(row.quantity, row.unit)}
                          </strong>
                        </td>
                        <td>
                          <ThresholdCell
                            row={row}
                            onSaved={(text) => {
                              setMessage({ kind: 'success', text });
                              reload();
                            }}
                            onFailed={(text) => setMessage({ kind: 'error', text })}
                          />
                        </td>
                        <td>
                          <StatusBadge kind={STOCK_STATUS_KINDS[row.status]}>
                            {STOCK_STATUS_LABELS[row.status]}
                          </StatusBadge>
                        </td>
                        <td>
                          <span className="inventory-updated">
                            {formatDateTime(row.updatedAt)}
                          </span>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="inventory-row-action"
                            onClick={() => setAdjusting({ productId: row.productId })}
                          >
                            Adjust stock
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}

      <AdjustStockDialog
        adjusting={adjusting}
        products={rows}
        onClose={() => setAdjusting(null)}
        onDone={handleAdjusted}
      />
    </main>
  );
}

function ThresholdCell({ row, onSaved, onFailed }) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  function startEditing() {
    setText(String(Number(row.threshold)));
    setError('');
    setEditing(true);
  }

  async function handleSave(event) {
    event.preventDefault();
    const found = validateThreshold(text);

    if (found.threshold) {
      setError(found.threshold);
      return;
    }

    setSaving(true);
    try {
      await updateLowStockThreshold(row.productId, toThresholdPayload(text));
      setEditing(false);
      onSaved(
        `Low-stock threshold for ${row.name} is now ${formatQuantity(text.trim(), row.unit)}.`,
      );
    } catch (err) {
      onFailed(friendlyDbError(err));
    } finally {
      setSaving(false);
    }
  }

  if (!editing) {
    return (
      <div className="inventory-threshold-display">
        <span>{formatQuantity(row.threshold, row.unit)}</span>
        <button type="button" onClick={startEditing}>Edit</button>
      </div>
    );
  }

  return (
    <form className="inventory-threshold-form" onSubmit={handleSave} noValidate>
      <label className="visually-hidden" htmlFor={`threshold-${row.productId}`}>
        Low-stock threshold for {row.name}
      </label>
      <input
        id={`threshold-${row.productId}`}
        type="text"
        inputMode="decimal"
        value={text}
        onChange={(event) => {
          setText(event.target.value);
          setError('');
        }}
        aria-invalid={Boolean(error)}
      />
      <button type="submit" className="inventory-save-button" disabled={saving}>
        {saving ? 'Saving…' : 'Save'}
      </button>
      <button
        type="button"
        className="inventory-cancel-button"
        onClick={() => setEditing(false)}
        disabled={saving}
      >
        Cancel
      </button>
      {error && <p className="inventory-field-error">{error}</p>}
    </form>
  );
}
