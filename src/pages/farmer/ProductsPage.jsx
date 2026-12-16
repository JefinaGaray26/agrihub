
import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Alert from '../../components/Alert.jsx';
import ConfirmDialog from '../../components/ConfirmDialog.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import InlineLoader from '../../components/InlineLoader.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import PageHero from '../../components/PageHero.jsx';
import { ProductFormModal } from './ProductFormPage.jsx';
import BulkProductForm from './BulkProductForm.jsx';
import { friendlyDbError } from '../../lib/dbErrors.js';
import {
  deleteProduct,
  firstOf,
  listCategories,
  listMyProducts,
  setProductListed,
} from '../../lib/farmerData.js';
import { formatPeso, formatQuantity } from '../../lib/format.js';
import { useLoad } from '../../lib/useLoad.js';
import './products-page.css';
import './product-form-page.css';

const NO_ITEMS = [];

// Displays the uploaded product image, or an agricultural fallback.
function ProductThumbnail({ src, name }) {
  // Remember which source failed, so a new image source is tried again automatically.
  const [failedSrc, setFailedSrc] = useState(null);
  const imageFailed = failedSrc === src;

  return (
    <div className="products-product-thumb">
      {src && !imageFailed ? (
        <img
          src={src}
          alt={`${name} product`}
          loading="lazy"
          onError={() => setFailedSrc(src)}
        />
      ) : (
        <span className="products-product-thumb-fallback" aria-hidden="true">
          🌱
        </span>
      )}
    </div>
  );
}

export default function ProductsPage() {
  const location = useLocation();
  const navigate = useNavigate();

  const [message, setMessage] = useState(
    location.state && location.state.flash
      ? { kind: 'success', text: location.state.flash }
      : null,
  );

  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [status, setStatus] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [productModalOpen, setProductModalOpen] = useState(false);
  const [bulkModalOpen, setBulkModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);

  const { data, loading, error, reload } = useLoad(
    () => Promise.all([listMyProducts(), listCategories()]),
    [],
  );

  useEffect(() => {
    if (location.state && location.state.flash) {
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.state, location.pathname, navigate]);

  const products = data ? data[0] : NO_ITEMS;
  const categories = data ? data[1] : NO_ITEMS;

  const counts = useMemo(() => ({
    total: products.length,
    listed: products.filter((product) => product.is_listed).length,
    unlisted: products.filter((product) => !product.is_listed).length,
    outOfStock: products.filter((product) => {
      const stock = firstOf(product.inventory);
      return !stock || Number(stock.quantity_available) <= 0;
    }).length,
  }), [products]);

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();

    return products.filter((product) => {
      if (term && !product.name.toLowerCase().includes(term)) return false;
      if (categoryId && product.category_id !== categoryId) return false;
      if (status === 'listed' && !product.is_listed) return false;
      if (status === 'unlisted' && product.is_listed) return false;
      return true;
    });
  }, [products, search, categoryId, status]);

  const hasFilters = Boolean(search || categoryId || status);

  function clearFilters() {
    setSearch('');
    setCategoryId('');
    setStatus('');
  }

  function openAddModal() {
    setEditingProduct(null);
    setProductModalOpen(true);
  }

  function openEditModal(product) {
    setEditingProduct(product);
    setProductModalOpen(true);
  }

  function closeProductModal() {
    setProductModalOpen(false);
    setEditingProduct(null);
  }

  function handleProductSaved(result) {
    setProductModalOpen(false);
    setEditingProduct(null);

    setMessage({
      kind: 'success',
      text: result.isEdit
        ? `"${result.name}" was updated successfully.`
        : `"${result.name}" was added. Its stock starts at 0. Record a harvest to add stock.`,
    });

    reload();
  }

  function handleBulkSaved(count) {
    setMessage({
      kind: 'success',
      text: `${count} product${count === 1 ? '' : 's'} successfully added. New product stock starts at 0.`,
    });
    reload();
  }

  async function handleToggle(product) {
    setMessage(null);
    setBusyId(product.id);

    try {
      await setProductListed(product.id, !product.is_listed);
      setMessage({
        kind: 'success',
        text: product.is_listed
          ? `"${product.name}" is now unlisted.`
          : `"${product.name}" is now listed.`,
      });
      reload();
    } catch (err) {
      setMessage({ kind: 'error', text: friendlyDbError(err) });
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete() {
    if (!toDelete) return;

    setMessage(null);
    setDeleting(true);

    try {
      await deleteProduct(toDelete.id);
      setMessage({ kind: 'success', text: `"${toDelete.name}" was deleted.` });
      reload();
    } catch (err) {
      setMessage({ kind: 'error', text: friendlyDbError(err, 'delete-product') });
    } finally {
      setDeleting(false);
      setToDelete(null);
    }
  }

  const addButton = (
    <button
      type="button"
      className="products-button products-button-primary"
      onClick={openAddModal}
      disabled={!data}
    >
      <span aria-hidden="true">＋</span>
      Add product
    </button>
  );

  const bulkButton = (
    <button
      type="button"
      className="products-button products-button-secondary"
      onClick={() => setBulkModalOpen(true)}
      disabled={!data || categories.length === 0}
    >
      <span aria-hidden="true">▦</span>
      Bulk add products
    </button>
  );

  return (
    <main className="farmer-products-page">
      <PageHero
        eyebrow="FARM MANAGEMENT"
        title="My Products"
        description="Manage your agricultural products, monitor availability, and control which products appear in the AGRIHUB marketplace."
        image="https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1800&q=85"
        imageAlt="Fresh vegetables and agricultural produce at a market"
      >
        {addButton}
        {bulkButton}
      </PageHero>

      {message && (
        <div className="products-message">
          <Alert kind={message.kind}>{message.text}</Alert>
        </div>
      )}

      {loading && !data && (
        <InlineLoader label="Loading your products…" />
      )}

      {error && (
        <div className="products-error">
          <Alert kind="error">{error}</Alert>
          <button
            type="button"
            className="products-button products-button-secondary"
            onClick={reload}
          >
            Try again
          </button>
        </div>
      )}

      {data && products.length === 0 && (
        <section className="products-empty-panel">
          <EmptyState title="You have no products yet">
            Add your first agricultural product to start building your catalog.
            Stock is added later by recording a harvest. You can add products
            individually or use Bulk add products above.
          </EmptyState>
        </section>
      )}

      {data && products.length > 0 && (
        <>
          <section className="products-summary" aria-label="Product summary">
            <article className="products-summary-card products-summary-total">
              <div className="products-summary-top">
                <span>Total products</span>
                <span className="products-summary-icon" aria-hidden="true">▦</span>
              </div>
              <strong>{counts.total}</strong>
              <small>Products in your catalog</small>
            </article>

            <article className="products-summary-card products-summary-listed">
              <div className="products-summary-top">
                <span>Listed</span>
                <span className="products-summary-icon" aria-hidden="true">✓</span>
              </div>
              <strong>{counts.listed}</strong>
              <small>Visible as listed products</small>
            </article>

            <article className="products-summary-card products-summary-unlisted">
              <div className="products-summary-top">
                <span>Unlisted</span>
                <span className="products-summary-icon" aria-hidden="true">—</span>
              </div>
              <strong>{counts.unlisted}</strong>
              <small>Not currently listed</small>
            </article>

            <article className="products-summary-card products-summary-stock">
              <div className="products-summary-top">
                <span>Out of stock</span>
                <span className="products-summary-icon" aria-hidden="true">!</span>
              </div>
              <strong>{counts.outOfStock}</strong>
              <small>Products with no available stock</small>
            </article>
          </section>

          <section className="products-workspace">
            <div className="products-workspace-heading">
              <div>
                <p className="products-section-kicker">PRODUCT CATALOG</p>
                <h2>Product records</h2>
                <p>
                  Review product details and manage marketplace listing status.
                </p>
              </div>
              <span className="products-record-count">
                Showing <strong>{visible.length}</strong> of {products.length}
              </span>
            </div>

            <div className="products-toolbar" role="search">
              <div className="products-search-field">
                <label htmlFor="product-search">Search product</label>
                <div className="products-input-wrap">
                  <span aria-hidden="true">⌕</span>
                  <input
                    id="product-search"
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search by product name..."
                  />
                </div>
              </div>

              <div className="products-filter-field">
                <label htmlFor="product-category">Category</label>
                <select
                  id="product-category"
                  value={categoryId}
                  onChange={(event) => setCategoryId(event.target.value)}
                >
                  <option value="">All categories</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="products-filter-field">
                <label htmlFor="product-status">Listing status</label>
                <select
                  id="product-status"
                  value={status}
                  onChange={(event) => setStatus(event.target.value)}
                >
                  <option value="">All statuses</option>
                  <option value="listed">Listed</option>
                  <option value="unlisted">Unlisted</option>
                </select>
              </div>

              {hasFilters && (
                <button
                  type="button"
                  className="products-clear-button"
                  onClick={clearFilters}
                >
                  Clear filters
                </button>
              )}
            </div>

            {visible.length === 0 ? (
              <div className="products-no-results">
                <EmptyState title="No products match your search">
                  Try a different name or clear the filters to see all products.
                </EmptyState>
                {hasFilters && (
                  <button
                    type="button"
                    className="products-button products-button-secondary"
                    onClick={clearFilters}
                  >
                    Clear filters
                  </button>
                )}
              </div>
            ) : (
              <div className="products-card-grid">
                {visible.map((product) => {
                  const stock = firstOf(product.inventory);
                  const quantity = stock ? stock.quantity_available : null;
                  const category = firstOf(product.categories);
                  const noStock = Number(quantity) <= 0;

                  return (
                    <article
                      className="products-product-card"
                      key={product.id}
                    >
                      <div className="products-card-image">
                        <ProductThumbnail
                          src={product.image_url}
                          name={product.name}
                        />

                        <span className="products-card-status">
                          <StatusBadge
                            kind={product.is_listed ? 'success' : 'neutral'}
                          >
                            {product.is_listed ? 'Listed' : 'Unlisted'}
                          </StatusBadge>
                        </span>
                      </div>

                      <div className="products-card-content">
                        <span className="products-category">
                          {category ? category.name : 'Uncategorized'}
                        </span>

                        <h3 className="products-card-name">
                          {product.name}
                        </h3>

                        <div className="products-card-price">
                          <strong>
                            {formatPeso(product.price_per_unit)}
                          </strong>
                          <span>/ {product.unit}</span>
                        </div>

                        <div className="products-card-stock">
                          <span>Available stock</span>
                          <strong>
                            {formatQuantity(quantity, product.unit)}
                          </strong>
                        </div>

                        {product.is_listed && noStock && (
                          <p className="products-stock-warning">
                            Listed but unavailable until stock is added
                          </p>
                        )}

                        <div className="products-card-actions">
                          <button
                            type="button"
                            className="products-action products-action-edit"
                            onClick={() => openEditModal(product)}
                          >
                            Edit
                          </button>

                          <button
                            type="button"
                            className="products-action products-action-toggle"
                            onClick={() => handleToggle(product)}
                            disabled={busyId === product.id}
                          >
                            {busyId === product.id
                              ? 'Please wait…'
                              : product.is_listed ? 'Unlist' : 'List'}
                          </button>

                          <button
                            type="button"
                            className="products-action products-action-delete"
                            onClick={() => setToDelete(product)}
                            disabled={busyId === product.id}
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}

      {productModalOpen && data && (
        <ProductFormModal
          categories={categories}
          product={editingProduct}
          onClose={closeProductModal}
          onSaved={handleProductSaved}
        />
      )}

      {bulkModalOpen && data && (
        <BulkProductForm
          categories={categories}
          onClose={() => setBulkModalOpen(false)}
          onSaved={handleBulkSaved}
        />
      )}

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete this product?"
        confirmLabel="Delete product"
        danger
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={() => setToDelete(null)}
      >
        <p>
          <strong>{toDelete ? toDelete.name : ''}</strong> will be removed permanently.
          If it already has harvest, stock or order history, the database will refuse,
          and you can unlist it instead.
        </p>
      </ConfirmDialog>
    </main>
  );
}
