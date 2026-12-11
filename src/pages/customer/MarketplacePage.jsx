import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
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

const NO_ITEMS = [];

// The customer marketplace: search, category filter, pages and product details.
// Search, category and page live in the web address (?q=...&category=...&page=2),
// so Refresh, Back and shared links all show the same list.
export default function MarketplacePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const queryKey = searchParams.toString();
  const params = useMemo(() => parseMarketplaceParams(new URLSearchParams(queryKey)), [queryKey]);
  const [selected, setSelected] = useState(null);

  const categoriesLoad = useLoad(() => listCategories(), []);
  const { data, loading, error, reload } = useLoad(
    () => listMarketplaceProducts(params),
    [params.search, params.categoryId, params.page],
  );

  const categories = categoriesLoad.data || NO_ITEMS;
  const hasFilters = Boolean(params.search || params.categoryId);

  // Changing a filter goes back to page 1. Changing the page keeps the filters.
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

  return (
    <div className="stack-lg">
      <div>
        <p className="eyebrow">Customer</p>
        <h1 className="h1">Marketplace</h1>
        <p className="muted">Fresh products listed by farmers. Search by product name or description.</p>
      </div>

      {/* The key resets the typed text when the address changes (for example with the Back button). */}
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

      {loading && !data && <InlineLoader label="Loading products…" />}

      {error && (
        <div className="stack">
          <Alert kind="error">{error}</Alert>
          <div>
            <button type="button" className="btn btn-ghost" onClick={reload}>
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
                <button type="button" className="btn btn-primary" onClick={() => goToPage(1)}>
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
                <button type="button" className="btn btn-primary" onClick={clearFilters}>
                  Clear search and filters
                </button>
              }
            >
              Try a different word or another category.
            </EmptyState>
          ) : (
            <EmptyState title="No products are available yet">
              Farmers have not listed any products with stock. Please check again later.
            </EmptyState>
          )}
        </>
      )}

      {data && data.products.length > 0 && (
        <>
          <p className="muted" aria-live="polite">
            Page {params.page}: {data.products.length} product{data.products.length === 1 ? '' : 's'}
          </p>
          <div className="product-grid">
            {data.products.map((product) => (
              <ProductCard key={product.productId} product={product} onView={setSelected} />
            ))}
          </div>
          <nav className="pager" aria-label="Marketplace pages">
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => goToPage(params.page - 1)}
              disabled={params.page <= 1 || loading}
            >
              Previous
            </button>
            <span className="muted">Page {params.page}</span>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => goToPage(params.page + 1)}
              disabled={!data.hasMore || loading}
            >
              Next
            </button>
          </nav>
        </>
      )}

      <ProductDetailsDialog product={selected} onClose={() => setSelected(null)} />
    </div>
  );
}

// The search box and the category dropdown.
function MarketplaceFilters({ params, categories, categoriesFailed, hasFilters, onSearch, onCategory, onClear }) {
  const [text, setText] = useState(params.search);

  function handleSubmit(event) {
    event.preventDefault();
    onSearch(text);
  }

  return (
    <form className="market-toolbar" role="search" onSubmit={handleSubmit}>
      <div className="field market-search">
        <label htmlFor="market-search">Search products</label>
        <div className="search-row">
          <input
            id="market-search"
            type="search"
            value={text}
            maxLength={SEARCH_MAX_LENGTH}
            onChange={(event) => setText(event.target.value)}
            placeholder="e.g. tomato"
          />
          <button type="submit" className="btn btn-primary">
            Search
          </button>
        </div>
      </div>
      <div className="field">
        <label htmlFor="market-category">Category</label>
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
        {categoriesFailed && <p className="field-hint">Categories could not be loaded. You can still search.</p>}
      </div>
      {hasFilters && (
        <div className="market-clear">
          <button type="button" className="btn btn-ghost" onClick={onClear}>
            Clear
          </button>
        </div>
      )}
    </form>
  );
}
