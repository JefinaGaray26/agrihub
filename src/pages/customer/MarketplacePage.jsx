
import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useCart } from '../../cart/useCart.js';
import Alert from '../../components/Alert.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import InlineLoader from '../../components/InlineLoader.jsx';
import ProductCard from '../../components/ProductCard.jsx';
import ProductDetailsDialog from '../../components/ProductDetailsDialog.jsx';
import { listCategories, listMarketplaceProducts } from '../../lib/customerData.js';
import {
  SEARCH_MAX_LENGTH,
  buildMarketplaceQuery,
  parseMarketplaceParams,
} from '../../lib/marketplace.js';
import { useLoad } from '../../lib/useLoad.js';
import './marketplace-page.css';

const NO_ITEMS = [];

export default function MarketplacePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const cart = useCart();
  const queryKey = searchParams.toString();

  const params = useMemo(
    () => parseMarketplaceParams(new URLSearchParams(queryKey)),
    [queryKey],
  );

  const [selected, setSelected] = useState(null);
  const [cartMessage, setCartMessage] = useState({ kind: '', text: '' });

  const categoriesLoad = useLoad(() => listCategories(), []);

  const { data, loading, error, reload } = useLoad(
    () => listMarketplaceProducts(params),
    [params.search, params.categoryId, params.page],
  );

  const categories = categoriesLoad.data || NO_ITEMS;
  const hasFilters = Boolean(params.search || params.categoryId);

  function updateParams(changes) {
    const next = { ...params, ...changes };

    if (!('page' in changes)) {
      next.page = 1;
    }

    setSearchParams(buildMarketplaceQuery(next));
  }

  function goToPage(page) {
    updateParams({ page });
    window.scrollTo(0, 0);
  }

  function clearFilters() {
    setSearchParams(buildMarketplaceQuery({}));
  }

  function handleAddToCart(product, quantity = '1') {
    const result = cart.add(product, quantity);

    if (result.error) {
      setCartMessage({ kind: 'error', text: result.error });
      return false;
    }

    setCartMessage({
      kind: 'success',
      text: `${product.name} added to your cart.`,
    });

    return true;
  }

  return (
    <main className="marketplace-page">
      <section className="marketplace-hero">
        <div className="marketplace-hero-content">
          <p className="marketplace-eyebrow">AGRIHUB • FARM TO TABLE</p>

          <h1>
            Fresh from the
            <span>farm to you.</span>
          </h1>

          <p>
            Discover fresh agricultural products directly from local farmers.
            Find what you need and support our farming community.
          </p>

          <div className="marketplace-hero-note">
            <span>🌱</span>
            Fresh products. Local farmers. One marketplace.
          </div>
        </div>

        <div className="marketplace-hero-visual" aria-hidden="true">
          <div className="marketplace-hero-glow" />
          <div className="marketplace-hero-orbit">
            <span>🌾</span>
          </div>
          <div className="marketplace-floating-label">
            GROWN WITH CARE
          </div>
        </div>
      </section>

      <section className="marketplace-catalog">
        <div className="marketplace-heading">
          <div>
            <p className="marketplace-eyebrow">EXPLORE OUR SELECTION</p>
            <h2>Marketplace</h2>
            <p className="marketplace-subtitle">
              Find fresh products listed by our farmers.
            </p>
          </div>
        </div>

        <MarketplaceFilters
          key={params.search}
          params={params}
          categories={categories}
          categoriesFailed={Boolean(categoriesLoad.error)}
          hasFilters={hasFilters}
          onSearch={(search) => updateParams({ search })}
          onCategory={(categoryId) => updateParams({ categoryId })}
          onClear={clearFilters}
        />

        {cartMessage.text && (
          <Alert kind={cartMessage.kind === 'success' ? 'info' : 'error'}>
            {cartMessage.text}
          </Alert>
        )}

        {loading && !data && (
          <InlineLoader label="Loading products…" />
        )}

        {error && (
          <div className="stack">
            <Alert kind="error">{error}</Alert>
            <div>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={reload}
              >
                Try again
              </button>
            </div>
          </div>
        )}

        {data && data.products.length === 0 && (
          <>
            {params.page > 1 ? (
              <EmptyState
                title="No products on this page"
                action={
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => goToPage(1)}
                  >
                    Go to the first page
                  </button>
                }
              >
                There are no more products. The list may have changed.
              </EmptyState>
            ) : hasFilters ? (
              <EmptyState
                title="No products match your search"
                action={
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={clearFilters}
                  >
                    Clear search and filters
                  </button>
                }
              >
                Try a different word or another category.
              </EmptyState>
            ) : (
              <EmptyState title="No products are available yet">
                Farmers have not listed any products with stock.
                Please check again later.
              </EmptyState>
            )}
          </>
        )}

        {data && data.products.length > 0 && (
          <>
            <div className="marketplace-results-heading">
              <p aria-live="polite">
                Showing {data.products.length} product
                {data.products.length === 1 ? '' : 's'}
                <span> • Page {params.page}</span>
              </p>
            </div>

            <div className="product-grid marketplace-product-grid">
              {data.products.map((product) => (
                <ProductCard
                  key={product.productId}
                  product={product}
                  onView={setSelected}
                  onAdd={() => handleAddToCart(product)}
                />
              ))}
            </div>

            <nav className="pager marketplace-pager" aria-label="Marketplace pages">
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => goToPage(params.page - 1)}
                disabled={params.page <= 1 || loading}
              >
                ← Previous
              </button>

              <span className="muted">Page {params.page}</span>

              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => goToPage(params.page + 1)}
                disabled={!data.hasMore || loading}
              >
                Next →
              </button>
            </nav>
          </>
        )}
      </section>

      <ProductDetailsDialog
        product={selected}
        onClose={() => setSelected(null)}
        onAdd={handleAddToCart}
      />
    </main>
  );
}

function MarketplaceFilters({
  params,
  categories,
  categoriesFailed,
  hasFilters,
  onSearch,
  onCategory,
  onClear,
}) {
  const [text, setText] = useState(params.search);

  function handleSubmit(event) {
    event.preventDefault();
    onSearch(text);
  }

  return (
    <form
      className="market-toolbar marketplace-toolbar"
      role="search"
      onSubmit={handleSubmit}
    >
      <div className="field market-search">
        <label htmlFor="market-search">Search products</label>

        <div className="search-row">
          <input
            id="market-search"
            type="search"
            value={text}
            maxLength={SEARCH_MAX_LENGTH}
            onChange={(event) => setText(event.target.value)}
            placeholder="Search vegetables, fruits, rice..."
          />

          <button type="submit" className="btn btn-primary">
            Search
          </button>
        </div>
      </div>

      <div className="field">
        <label htmlFor="market-category">Product category</label>

        <select
          id="market-category"
          value={params.categoryId}
          onChange={(event) => onCategory(event.target.value)}
          disabled={categoriesFailed}
        >
          <option value="">All categories</option>

          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>

        {categoriesFailed && (
          <p className="field-hint">
            Categories could not be loaded. You can still search.
          </p>
        )}
      </div>

      {hasFilters && (
        <div className="market-clear">
          <button
            type="button"
            className="btn btn-ghost"
            onClick={onClear}
          >
            Clear filters
          </button>
        </div>
      )}
    </form>
  );
}
