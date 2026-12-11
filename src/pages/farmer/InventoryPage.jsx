import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../auth/useAuth.js';
import AdjustStockDialog from '../../components/AdjustStockDialog.jsx';
import Alert from '../../components/Alert.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import InlineLoader from '../../components/InlineLoader.jsx';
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

// The farmer's inventory: stock levels, low-stock monitoring, threshold editing and manual adjustments.
export default function InventoryPage() {
  const { profile } = useAuth();
  const [message, setMessage] = useState(null);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState('');
  const [adjusting, setAdjusting] = useState(null);

  const { data, loading, error, reload } = useLoad(() => listMyInventory(profile.id), [profile.id]);

  const rows = useMemo(() => normalizeInventoryRows(data), [data]);
  const counts = useMemo(() => countByStatus(rows), [rows]);
  const categories = useMemo(() => [...new Set(rows.map((row) => row.category).filter(Boolean))].sort(), [rows]);

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    return rows.filter((row) => {
      if (term && !row.name.toLowerCase().includes(term)) {
        return false;
      }
      if (category && row.category !== category) {
        return false;
      }
      if (status && row.status !== status) {
        return false;
      }
      return true;
    });
  }, [rows, search, category, status]);

  function handleAdjusted(text) {
    setAdjusting(null);
    setMessage({ kind: 'success', text });
    reload();
  }

  return (
    <div className="stack-lg">
      <div className="page-header">
        <div>
          <p className="eyebrow">Farmer</p>
          <h1 className="h1">My inventory</h1>
        </div>
        <div className="row-actions">
          <Link className="btn btn-ghost" to="/farmer/stock-history">
            Stock history
          </Link>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setAdjusting({ productId: '' })}
            disabled={rows.length === 0}
          >
            Adjust stock
          </button>
        </div>
      </div>

      {message && <Alert kind={message.kind}>{message.text}</Alert>}

      {loading && !data && <InlineLoader label="Loading your inventory…" />}

      {error && (
        <div className="stack">
          <Alert kind="error">{error}</Alert>
          <button type="button" className="btn btn-ghost" onClick={reload}>
            Try again
          </button>
        </div>
      )}

      {data && rows.length === 0 && (
        <EmptyState
          title="No inventory yet"
          action={
            <Link className="btn btn-primary" to="/farmer/products/new">
              Add product
            </Link>
          }
        >
          Every product you add gets an inventory record automatically, starting at 0.
        </EmptyState>
      )}

      {data && rows.length > 0 && (
        <>
          <p className="muted">
            {rows.length} product{rows.length === 1 ? '' : 's'}: {counts.out} out of stock, {counts.low} low on stock.
            Stock goes up when you record a harvest and changes only through harvests, orders and manual adjustments.
          </p>

          <div className="toolbar" role="search">
            <div className="field">
              <label htmlFor="inventory-search">Search by name</label>
              <input
                id="inventory-search"
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="e.g. tomato"
              />
            </div>
            <div className="field">
              <label htmlFor="inventory-category">Category</label>
              <select id="inventory-category" value={category} onChange={(event) => setCategory(event.target.value)}>
                <option value="">All categories</option>
                {categories.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="inventory-status">Stock status</label>
              <select id="inventory-status" value={status} onChange={(event) => setStatus(event.target.value)}>
                <option value="">All</option>
                <option value="out">Out of stock</option>
                <option value="low">Low stock</option>
                <option value="ok">In stock</option>
              </select>
            </div>
          </div>

          {visible.length === 0 ? (
            <EmptyState title="No products match your filters">Try a different name or clear the filters.</EmptyState>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th scope="col">Product</th>
                    <th scope="col">Category</th>
                    <th scope="col" className="num">
                      Available
                    </th>
                    <th scope="col">Low-stock threshold</th>
                    <th scope="col">Status</th>
                    <th scope="col">Last updated</th>
                    <th scope="col">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((row) => (
                    <tr key={row.productId}>
                      <th scope="row">{row.name}</th>
                      <td>{row.category || '—'}</td>
                      <td className="num">{formatQuantity(row.quantity, row.unit)}</td>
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
                        <StatusBadge kind={STOCK_STATUS_KINDS[row.status]}>{STOCK_STATUS_LABELS[row.status]}</StatusBadge>
                      </td>
                      <td>{formatDateTime(row.updatedAt)}</td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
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
        </>
      )}

      <AdjustStockDialog adjusting={adjusting} products={rows} onClose={() => setAdjusting(null)} onDone={handleAdjusted} />
    </div>
  );
}

// Shows the threshold, and lets the farmer edit it in place.
// Only low_stock_threshold is ever sent: quantity_available is never part of this update.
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
      onSaved(`Low-stock threshold for ${row.name} is now ${formatQuantity(text.trim(), row.unit)}.`);
    } catch (err) {
      onFailed(friendlyDbError(err));
    } finally {
      setSaving(false);
    }
  }

  if (!editing) {
    return (
      <div className="row-actions">
        <span>{formatQuantity(row.threshold, row.unit)}</span>
        <button type="button" className="btn btn-ghost btn-sm" onClick={startEditing}>
          Edit
        </button>
      </div>
    );
  }

  return (
    <form className="threshold-form" onSubmit={handleSave} noValidate>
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
      <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
        {saving ? 'Saving…' : 'Save'}
      </button>
      <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditing(false)} disabled={saving}>
        Cancel
      </button>
      {error && <p className="field-error">{error}</p>}
    </form>
  );
}
