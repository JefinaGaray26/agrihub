import { formatPeso } from '../lib/format.js';
import { farmLabel, shortDescription, stockLabel } from '../lib/marketplace.js';
import ProductImage from './ProductImage.jsx';

// One product in the marketplace grid. It shows the farm NAME only (never its location or contact details).
export default function ProductCard({ product, onView }) {
  return (
    <article className="product-card">
      <ProductImage product={product} />
      <div className="product-body">
        {product.categoryName && <p className="product-category">{product.categoryName}</p>}
        <h2 className="product-name">{product.name}</h2>
        <p className="product-farm">Farm: {farmLabel(product.farmName)}</p>
        {product.description && <p className="muted">{shortDescription(product.description)}</p>}
        <p className="product-price">
          <strong>{formatPeso(product.price)}</strong> <span className="muted">per {product.unit}</span>
        </p>
        <p className="product-stock">{stockLabel(product.quantity, product.unit)}</p>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => onView(product)}
          aria-label={`View details for ${product.name}`}
        >
          View details
        </button>
      </div>
    </article>
  );
}
