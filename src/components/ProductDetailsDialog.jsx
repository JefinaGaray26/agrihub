import { useEffect, useId, useRef } from 'react';
import { farmLabel, priceLabel, stockLabel } from '../lib/marketplace.js';
import ProductImage from './ProductImage.jsx';

// The product details window. "product" is a normalized product, or null when closed.
// It only shows what the marketplace function already returned: no extra database request is made.
export default function ProductDetailsDialog({ product, onClose }) {
  if (!product) {
    return null;
  }
  // The key gives every product a fresh window.
  return <Details key={product.productId} product={product} onClose={onClose} />;
}

function Details({ product, onClose }) {
  const dialogRef = useRef(null);
  const titleId = useId();

  // Open the real modal dialog as soon as this window appears.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) {
      dialog.showModal();
    }
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="dialog dialog-wide"
      aria-labelledby={titleId}
      onCancel={(event) => {
        // The Escape key: let our own state close it.
        event.preventDefault();
        onClose();
      }}
    >
      <div className="stack">
        <ProductImage product={product} size="large" />
        <div>
          {product.categoryName && <p className="product-category">{product.categoryName}</p>}
          <h2 id={titleId} className="h2">
            {product.name}
          </h2>
        </div>

        <dl className="detail-list">
          <div>
            <dt>Price</dt>
            <dd>{priceLabel(product.price, product.unit)}</dd>
          </div>
          <div>
            <dt>Available</dt>
            <dd>{stockLabel(product.quantity, product.unit)}</dd>
          </div>
          <div>
            <dt>Farm</dt>
            <dd>{farmLabel(product.farmName)}</dd>
          </div>
        </dl>

        {product.description ? (
          <p className="product-description">{product.description}</p>
        ) : (
          <p className="muted">The farmer has not added a description.</p>
        )}

        <p className="muted">Available stock can change while you browse. Ordering is added in the next step.</p>

        <div className="dialog-actions">
          <button type="button" className="btn btn-primary" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </dialog>
  );
}
