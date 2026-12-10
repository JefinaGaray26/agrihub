import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Alert from '../../components/Alert.jsx';
import ConfirmDialog from '../../components/ConfirmDialog.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import InlineLoader from '../../components/InlineLoader.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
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

// One shared empty list, so "nothing loaded yet" is always the same object between renders.
const NO_ITEMS = [];

// The farmer's product list: search, filter, list/unlist, edit and delete.
export default function ProductsPage() {
  const location = useLocation();
  const navigate = useNavigate();

  // A success message sent by the form page after saving (see ProductFormPage).
  const [message, setMessage] = useState(
    location.state && location.state.flash ? { kind: 'success', text: location.state.flash } : null,
  );
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [status, setStatus] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const { data, loading, error, reload } = useLoad(
    () => Promise.all([listMyProducts(), listCategories()]),
    [],
  );

  // Clear the saved message from the browser history so a refresh does not show it again.
  useEffect(() => {
    if (location.state && location.state.flash) {
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.state, location.pathname, navigate]);

  const products = data ? data[0] : NO_ITEMS;
  const categories = data ? data[1] : NO_ITEMS;

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    return products.filter((product) => {
      if (term && !product.name.toLowerCase().includes(term)) {
        return false;
      }
      if (categoryId && product.category_id !== categoryId) {
        return false;
      }
      if (status === 'listed' && !product.is_listed) {
        return false;
      }
      if (status === 'unlisted' && product.is_listed) {
        return false;
      }
      return true;
    });
  }, [products, search, categoryId, status]);

  async function handleToggle(product) {
    setMessage(null);
    setBusyId(product.id);
    try {
      await setProductListed(product.id, !product.is_listed);
      setMessage({
        kind: 'success',
        text: product.is_listed ? `"${product.name}" is now unlisted.` : `"${product.name}" is now listed.`,
      });
      reload();
    } catch (err) {
      setMessage({ kind: 'error', text: friendlyDbError(err) });
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete() {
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
    <Link className="btn btn-primary" to="/farmer/products/new">
      Add product
    </Link>
  );

  return (
    <div className="stack-lg">
      <div className="page-header">
        <div>
          <p className="eyebrow">Farmer</p>
          <h1 className="h1">My products</h1>
        </div>
        {addButton}
      </div>

      {message && <Alert kind={message.kind}>{message.text}</Alert>}

      {loading && !data && <InlineLoader label="Loading your products…" />}

      {error && (
        <div className="stack">
          <Alert kind="error">{error}</Alert>
          <button type="button" className="btn btn-ghost" onClick={reload}>
            Try again
          </button>
        </div>
      )}

      {data && products.length === 0 && (
        <EmptyState title="You have no products yet" action={addButton}>
          Add your first product. Stock is added later by recording a harvest.
        </EmptyState>
      )}

      {data && products.length > 0 && (
        <>
          <div className="toolbar" role="search">
            <div className="field">
              <label htmlFor="product-search">Search by name</label>
              <input
                id="product-search"
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="e.g. tomato"
              />
            </div>
            <div className="field">
              <label htmlFor="product-category">Category</label>
              <select id="product-category" value={categoryId} onChange={(event) => setCategoryId(event.target.value)}>
                <option value="">All categories</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="product-status">Status</label>
              <select id="product-status" value={status} onChange={(event) => setStatus(event.target.value)}>
                <option value="">All</option>
                <option value="listed">Listed</option>
                <option value="unlisted">Unlisted</option>
              </select>
            </div>
          </div>

          {visible.length === 0 ? (
            <EmptyState title="No products match your search">Try a different name or clear the filters.</EmptyState>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th scope="col">Product</th>
                    <th scope="col">Category</th>
                    <th scope="col" className="num">
                      Price
                    </th>
                    <th scope="col" className="num">
                      Stock
                    </th>
                    <th scope="col">Status</th>
                    <th scope="col">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((product) => {
                    const stock = firstOf(product.inventory);
                    const quantity = stock ? stock.quantity_available : null;
                    const category = firstOf(product.categories);
                    const noStock = Number(quantity) <= 0;
                    return (
                      <tr key={product.id}>
                        <th scope="row">{product.name}</th>
                        <td>{category ? category.name : '—'}</td>
                        <td className="num">
                          {formatPeso(product.price_per_unit)} / {product.unit}
                        </td>
                        <td className="num">{formatQuantity(quantity, product.unit)}</td>
                        <td>
                          <StatusBadge kind={product.is_listed ? 'success' : 'neutral'}>
                            {product.is_listed ? 'Listed' : 'Unlisted'}
                          </StatusBadge>
                          {product.is_listed && noStock && (
                            <p className="field-hint">Hidden from customers until it has stock.</p>
                          )}
                        </td>
                        <td>
                          <div className="row-actions">
                            <Link className="btn btn-ghost btn-sm" to={`/farmer/products/${product.id}/edit`}>
                              Edit
                            </Link>
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              onClick={() => handleToggle(product)}
                              disabled={busyId === product.id}
                            >
                              {product.is_listed ? 'Unlist' : 'List'}
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => setToDelete(product)}
                              disabled={busyId === product.id}
                            >
                              Delete
                            </button>
                          </div>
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
          <strong>{toDelete ? toDelete.name : ''}</strong> will be removed permanently. If it already has harvest, stock
          or order history, the database will refuse, and you can unlist it instead.
        </p>
      </ConfirmDialog>
    </div>
  );
}
