
import { formatPeso } from '../lib/format.js';
import { farmLabel, shortDescription, stockLabel } from '../lib/marketplace.js';
import ProductImage from './ProductImage.jsx';
import './product-card.css';

export default function ProductCard({ product, onView, onAdd }) {
  const isOutOfStock = Number(product.quantity) <= 0;

  return (
    <article className="agri-product-card">
      <div className="agri-product-image-wrap">
        <ProductImage product={product} />

        <div className="agri-product-image-overlay" />

        {product.categoryName && (
          <span className="agri-product-category">
            {product.categoryName}
          </span>
        )}

        {isOutOfStock ? (
          <span className="agri-product-out">Out of stock</span>
        ) : (
          <span className="agri-product-available">
            <span className="agri-stock-dot" />
            Available
          </span>
        )}
      </div>

      <div className="agri-product-content">
        <div className="agri-product-info">
          <h2 className="agri-product-name">{product.name}</h2>

          <p className="agri-product-farm">
            <span aria-hidden="true">🌱</span>
            {farmLabel(product.farmName)}
          </p>

          {product.description ? (
            <p className="agri-product-description">
              {shortDescription(product.description)}
            </p>
          ) : (
            <p className="agri-product-description agri-product-no-description">
              Fresh farm produce from our local farmers.
            </p>
          )}
        </div>

        <div className="agri-product-details">
          <div className="agri-product-price-row">
            <span className="agri-product-price">
              {formatPeso(product.price)}
            </span>

            <span className="agri-product-unit">
              / {product.unit}
            </span>
          </div>

          <div className={`agri-product-stock ${isOutOfStock ? 'is-empty' : ''}`}>
            <span className="agri-stock-dot" />
            {stockLabel(product.quantity, product.unit)}
          </div>
        </div>

        <div className="agri-product-actions">
          <button
            type="button"
            className="agri-product-view"
            onClick={() => onView(product)}
            aria-label={`View details for ${product.name}`}
          >
            View Details
          </button>

          <button
            type="button"
            className="agri-product-add"
            onClick={() => onAdd(product)}
            disabled={isOutOfStock}
          >
            <span aria-hidden="true">＋</span>
            Add to Cart
          </button>
        </div>
      </div>
    </article>
  );
}
