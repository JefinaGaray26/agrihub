import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../auth/useAuth.js';
import Alert from '../../components/Alert.jsx';
import CorrectHarvestDialog from '../../components/CorrectHarvestDialog.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import InlineLoader from '../../components/InlineLoader.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import VoidHarvestDialog from '../../components/VoidHarvestDialog.jsx';
import { firstOf, listMyHarvests, listMyProductsForSelect } from '../../lib/farmerData.js';
import { formatDate, formatDateTime, formatQuantity } from '../../lib/format.js';
import { useLoad } from '../../lib/useLoad.js';

const NO_ITEMS = [];
const GRADE_KIND = { A: 'success', B: 'warning', C: 'neutral' };

// The farmer's harvest history, with Edit details, Correct quantity and Void for active harvests.
export default function HarvestsPage() {
  const { profile } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [message, setMessage] = useState(
    location.state && location.state.flash ? { kind: 'success', text: location.state.flash } : null,
  );
  const [productId, setProductId] = useState('');
  const [status, setStatus] = useState('');
  const [toCorrect, setToCorrect] = useState(null);
  const [toVoid, setToVoid] = useState(null);

  const { data, loading, error, reload } = useLoad(
    () => Promise.all([listMyHarvests(profile.id), listMyProductsForSelect(profile.id)]),
    [profile.id],
  );

  // Clear the saved message from the browser history so a refresh does not show it again.
  useEffect(() => {
    if (location.state && location.state.flash) {
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.state, location.pathname, navigate]);

  const harvests = data ? data[0] : NO_ITEMS;
  const products = data ? data[1] : NO_ITEMS;

  const visible = useMemo(
    () =>
      harvests.filter((harvest) => {
        if (productId && harvest.product_id !== productId) {
          return false;
        }
        if (status && harvest.status !== status) {
          return false;
        }
        return true;
      }),
    [harvests, productId, status],
  );

  // What the dialogs need to know about one harvest.
  function toDialogHarvest(harvest) {
    const product = firstOf(harvest.products);
    return {
      id: harvest.id,
      quantity: harvest.quantity,
      harvestDate: harvest.harvest_date,
      productName: product ? product.name : 'Product',
      unit: product ? product.unit : '',
    };
  }

  function handleDone(text) {
    setToCorrect(null);
    setToVoid(null);
    setMessage({ kind: 'success', text });
    reload();
  }

  const recordButton = (
    <Link className="btn btn-primary" to="/farmer/harvests/new">
      Record harvest
    </Link>
  );

  return (
    <div className="stack-lg">
      <div className="page-header">
        <div>
          <p className="eyebrow">Farmer</p>
          <h1 className="h1">My harvests</h1>
        </div>
        {recordButton}
      </div>

      {message && <Alert kind={message.kind}>{message.text}</Alert>}

      {loading && !data && <InlineLoader label="Loading your harvests…" />}

      {error && (
        <div className="stack">
          <Alert kind="error">{error}</Alert>
          <button type="button" className="btn btn-ghost" onClick={reload}>
            Try again
          </button>
        </div>
      )}

      {data && products.length === 0 && (
        <EmptyState
          title="Add a product first"
          action={
            <Link className="btn btn-primary" to="/farmer/products/new">
              Add product
            </Link>
          }
        >
          A harvest is recorded for one of your products, and you do not have any yet.
        </EmptyState>
      )}

      {data && products.length > 0 && harvests.length === 0 && (
        <EmptyState title="No harvests recorded yet" action={recordButton}>
          Record a harvest to add stock to one of your products.
        </EmptyState>
      )}

      {data && harvests.length > 0 && (
        <>
          <div className="toolbar toolbar-two" role="search">
            <div className="field">
              <label htmlFor="harvest-product">Product</label>
              <select id="harvest-product" value={productId} onChange={(event) => setProductId(event.target.value)}>
                <option value="">All products</option>
                {products.map((product) => (
                  <option key={product.id} value={product.id}>
                    {product.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="harvest-status">Status</label>
              <select id="harvest-status" value={status} onChange={(event) => setStatus(event.target.value)}>
                <option value="">All</option>
                <option value="active">Active</option>
                <option value="voided">Voided</option>
              </select>
            </div>
          </div>

          {visible.length === 0 ? (
            <EmptyState title="No harvests match your filters">Choose different filters to see more.</EmptyState>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th scope="col">Date</th>
                    <th scope="col">Product</th>
                    <th scope="col" className="num">
                      Quantity
                    </th>
                    <th scope="col">Grade</th>
                    <th scope="col">Location</th>
                    <th scope="col">Status</th>
                    <th scope="col">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((harvest) => {
                    const product = firstOf(harvest.products);
                    const isActive = harvest.status === 'active';
                    return (
                      <tr key={harvest.id}>
                        <th scope="row">{formatDate(harvest.harvest_date)}</th>
                        <td>{product ? product.name : '—'}</td>
                        <td className="num">{formatQuantity(harvest.quantity, product ? product.unit : '')}</td>
                        <td>
                          <StatusBadge kind={GRADE_KIND[harvest.quality_grade] || 'neutral'}>
                            Grade {harvest.quality_grade}
                          </StatusBadge>
                        </td>
                        <td>
                          {harvest.location}
                          {harvest.notes && <p className="field-hint">{harvest.notes}</p>}
                        </td>
                        <td>
                          <StatusBadge kind={isActive ? 'success' : 'danger'}>
                            {isActive ? 'Active' : 'Voided'}
                          </StatusBadge>
                          {!isActive && (
                            <p className="field-hint">
                              {formatDateTime(harvest.voided_at)}
                              {harvest.void_reason ? `: ${harvest.void_reason}` : ''}
                            </p>
                          )}
                        </td>
                        <td>
                          {isActive ? (
                            <div className="row-actions">
                              <Link className="btn btn-ghost btn-sm" to={`/farmer/harvests/${harvest.id}/edit`}>
                                Edit details
                              </Link>
                              <button
                                type="button"
                                className="btn btn-ghost btn-sm"
                                onClick={() => setToCorrect(toDialogHarvest(harvest))}
                              >
                                Correct quantity
                              </button>
                              <button
                                type="button"
                                className="btn btn-danger btn-sm"
                                onClick={() => setToVoid(toDialogHarvest(harvest))}
                              >
                                Void
                              </button>
                            </div>
                          ) : (
                            <span className="muted">No actions</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      <CorrectHarvestDialog harvest={toCorrect} onClose={() => setToCorrect(null)} onDone={handleDone} />
      <VoidHarvestDialog harvest={toVoid} onClose={() => setToVoid(null)} onDone={handleDone} />
    </div>
  );
}
