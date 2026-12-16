
import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../auth/useAuth.js';
import Alert from '../../components/Alert.jsx';
import CorrectHarvestDialog from '../../components/CorrectHarvestDialog.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import InlineLoader from '../../components/InlineLoader.jsx';
import PageHero from '../../components/PageHero.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import VoidHarvestDialog from '../../components/VoidHarvestDialog.jsx';
import { HarvestFormModal } from './HarvestFormPage.jsx';
import {
  firstOf,
  listMyHarvests,
  listMyProductsForSelect,
} from '../../lib/farmerData.js';
import { formatDate, formatDateTime, formatQuantity } from '../../lib/format.js';
import { useLoad } from '../../lib/useLoad.js';
import './harvests-page.css';

const NO_ITEMS = [];
const GRADE_KIND = { A: 'success', B: 'warning', C: 'neutral' };

export default function HarvestsPage() {
  const { profile } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [message, setMessage] = useState(
    location.state && location.state.flash
      ? { kind: 'success', text: location.state.flash }
      : null,
  );

  const [productId, setProductId] = useState('');
  const [status, setStatus] = useState('');
  const [toCorrect, setToCorrect] = useState(null);
  const [toVoid, setToVoid] = useState(null);
  const [showRecordModal, setShowRecordModal] = useState(false);

  const { data, loading, error, reload } = useLoad(
    () =>
      Promise.all([
        listMyHarvests(profile.id),
        listMyProductsForSelect(profile.id),
      ]),
    [profile.id],
  );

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
        if (productId && harvest.product_id !== productId) return false;
        if (status && harvest.status !== status) return false;
        return true;
      }),
    [harvests, productId, status],
  );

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

  function handleRecordSaved(text) {
    setShowRecordModal(false);
    setMessage({ kind: 'success', text });
    reload();
  }

  const recordButton = (
    <button
      type="button"
      className="harvest-record-button"
      onClick={() => setShowRecordModal(true)}
    >
      <span aria-hidden="true">＋</span>
      Record harvest
    </button>
  );

  return (
    <main className="farmer-harvests-page">
      <PageHero
        eyebrow="FARM MANAGEMENT"
        title="My Harvests"
        description="Track your harvest records, quantities, quality grades, and stock updates from your farm."
        image="https://images.unsplash.com/photo-1734261780213-765e29537e1f?auto=format&fit=crop&w=1800&q=85"
        imageAlt="Farmers harvesting crops by hand in a cultivated field"
      >
        {recordButton}
      </PageHero>

      {message && (
        <div className="harvests-message">
          <Alert kind={message.kind}>{message.text}</Alert>
        </div>
      )}

      {loading && !data && (
        <div className="harvests-state-card">
          <InlineLoader label="Loading your harvests…" />
        </div>
      )}

      {error && (
        <div className="harvests-error-card">
          <Alert kind="error">{error}</Alert>
          <button
            type="button"
            className="harvests-retry-button"
            onClick={reload}
          >
            Try again
          </button>
        </div>
      )}

      {data && products.length === 0 && (
        <div className="harvests-empty-card">
          <EmptyState
            title="Add a product first"
            action={
              <Link className="harvest-record-button" to="/farmer/products/new">
                Add product
              </Link>
            }
          >
            A harvest is recorded for one of your products, and you do not have any yet.
          </EmptyState>
        </div>
      )}

      {data && products.length > 0 && harvests.length === 0 && (
        <div className="harvests-empty-card">
          <EmptyState
            title="No harvests recorded yet"
            action={recordButton}
          >
            Record a harvest to add stock to one of your products.
          </EmptyState>
        </div>
      )}

      {data && harvests.length > 0 && (
        <>
          <section className="harvests-filter-panel">
            <div className="harvests-filter-heading">
              <div>
                <p className="harvests-eyebrow">RECORD MANAGEMENT</p>
                <h2>Filter harvests</h2>
              </div>
              <span className="harvests-filter-icon">⌕</span>
            </div>

            <div className="harvests-filter-grid" role="search">
              <div className="harvests-field">
                <label htmlFor="harvest-product">Product</label>
                <select
                  id="harvest-product"
                  value={productId}
                  onChange={(event) => setProductId(event.target.value)}
                >
                  <option value="">All products</option>
                  {products.map((product) => (
                    <option key={product.id} value={product.id}>
                      {product.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="harvests-field">
                <label htmlFor="harvest-status">Status</label>
                <select
                  id="harvest-status"
                  value={status}
                  onChange={(event) => setStatus(event.target.value)}
                >
                  <option value="">All statuses</option>
                  <option value="active">Active</option>
                  <option value="voided">Voided</option>
                </select>
              </div>

              {(productId || status) && (
                <button
                  type="button"
                  className="harvests-clear-button"
                  onClick={() => {
                    setProductId('');
                    setStatus('');
                  }}
                >
                  Clear filters
                </button>
              )}
            </div>
          </section>

          <section className="harvests-records-section">
            <div className="harvests-records-heading">
              <div>
                <p className="harvests-eyebrow">YOUR FARM RECORDS</p>
                <h2>Harvest history</h2>
              </div>
              <span className="harvests-count">
                {visible.length} {visible.length === 1 ? 'record' : 'records'}
              </span>
            </div>

            {visible.length === 0 ? (
              <div className="harvests-empty-card">
                <EmptyState title="No harvests match your filters">
                  Choose different filters to see more.
                </EmptyState>
              </div>
            ) : (
              <div className="harvests-table-wrap">
                <table className="harvests-table">
                  <thead>
                    <tr>
                      <th scope="col">Harvest date</th>
                      <th scope="col">Product</th>
                      <th scope="col">Quantity</th>
                      <th scope="col">Grade</th>
                      <th scope="col">Location / Notes</th>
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
                          <th scope="row">
                            <span className="harvests-date">
                              {formatDate(harvest.harvest_date)}
                            </span>
                          </th>

                          <td>
                            <strong className="harvests-product-name">
                              {product ? product.name : '—'}
                            </strong>
                          </td>

                          <td>
                            <strong className="harvests-quantity">
                              {formatQuantity(
                                harvest.quantity,
                                product ? product.unit : '',
                              )}
                            </strong>
                          </td>

                          <td>
                            <StatusBadge
                              kind={GRADE_KIND[harvest.quality_grade] || 'neutral'}
                            >
                              Grade {harvest.quality_grade}
                            </StatusBadge>
                          </td>

                          <td>
                            <div className="harvests-location">
                              {harvest.location || '—'}
                              {harvest.notes && <p>{harvest.notes}</p>}
                            </div>
                          </td>

                          <td>
                            <div className="harvests-status-cell">
                              <StatusBadge kind={isActive ? 'success' : 'danger'}>
                                {isActive ? 'Active' : 'Voided'}
                              </StatusBadge>

                              {!isActive && (
                                <p className="harvests-void-info">
                                  {formatDateTime(harvest.voided_at)}
                                  {harvest.void_reason
                                    ? `: ${harvest.void_reason}`
                                    : ''}
                                </p>
                              )}
                            </div>
                          </td>

                          <td>
                            {isActive ? (
                              <div className="harvests-row-actions">
                                <Link
                                  className="harvests-edit-button"
                                  to={`/farmer/harvests/${harvest.id}/edit`}
                                >
                                  Edit details
                                </Link>

                                <button
                                  type="button"
                                  className="harvests-correct-button"
                                  onClick={() =>
                                    setToCorrect(toDialogHarvest(harvest))
                                  }
                                >
                                  Correct quantity
                                </button>

                                <button
                                  type="button"
                                  className="harvests-void-button"
                                  onClick={() =>
                                    setToVoid(toDialogHarvest(harvest))
                                  }
                                >
                                  Void
                                </button>
                              </div>
                            ) : (
                              <span className="harvests-no-actions">
                                No actions
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}

      {showRecordModal && (
        <HarvestFormModal
          products={products}
          onClose={() => setShowRecordModal(false)}
          onSaved={handleRecordSaved}
        />
      )}

      <CorrectHarvestDialog
        harvest={toCorrect}
        onClose={() => setToCorrect(null)}
        onDone={handleDone}
      />

      <VoidHarvestDialog
        harvest={toVoid}
        onClose={() => setToVoid(null)}
        onDone={handleDone}
      />
    </main>
  );
}
