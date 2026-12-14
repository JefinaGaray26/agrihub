
import { useEffect, useId, useRef, useState } from 'react';
import { farmLabel, priceLabel, stockLabel } from '../lib/marketplace.js';
import ProductImage from './ProductImage.jsx';
import './product-details-dialog.css';

export default function ProductDetailsDialog({ product, onClose, onAdd }) {
  if (!product) {
    return null;
  }

  return (
    <Details
      key={product.productId}
      product={product}
      onClose={onClose}
      onAdd={onAdd}
    />
  );
}

function Details({ product, onClose, onAdd }) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const quantityId = useId();

  const [quantity, setQuantity] = useState('1');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const dialog = dialogRef.current;

    if (dialog && !dialog.open) {
      dialog.showModal();
    }

    return () => {
      if (dialog?.open) {
        dialog.close();
      }
    };
  }, []);

  function handleAdd() {
    const amount = Number(quantity);
    const available = Number(product.quantity);

    if (!Number.isFinite(amount) || amount <= 0) {
      setMessage('Please enter a valid quantity.');
      return;
    }

    if (amount > available) {
      setMessage('The requested quantity exceeds available stock.');
      return;
    }

    const added = onAdd(product, quantity);

    if (added) {
      setMessage('Product added to your cart.');
      setQuantity('1');
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="dialog dialog-wide product-details-dialog"
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <div className="product-details-content">
        <div className="product-details-top">
          <span className="product-details-label">PRODUCT DETAILS</span>
          <button
            type="button"
            className="product-details-close"
            onClick={onClose}
            aria-label="Close product details"
          >
            ×
          </button>
        </div>

        <div className="product-details-image">
          <ProductImage product={product} size="large" />
        </div>

        <div className="product-details-heading">
          {product.categoryName && (
            <p className="product-category">{product.categoryName}</p>
          )}

          <h2 id={titleId} className="h2">
            {product.name}
          </h2>

          <p className="product-details-farm">
            <span aria-hidden="true">🌾</span>
            {farmLabel(product.farmName)}
          </p>
        </div>

        <dl className="product-details-info">
          <div className="product-details-stat">
            <dt>Price</dt>
            <dd>{priceLabel(product.price, product.unit)}</dd>
          </div>

          <div className="product-details-stat">
            <dt>Available stock</dt>
            <dd>{stockLabel(product.quantity, product.unit)}</dd>
          </div>

          <div className="product-details-stat">
            <dt>Product unit</dt>
            <dd>{product.unit}</dd>
          </div>
        </dl>

        <section className="product-details-description">
          <h3>About this product</h3>

          {product.description ? (
            <p>{product.description}</p>
          ) : (
            <p className="muted">
              The farmer has not added a description.
            </p>
          )}
        </section>

        <div className="product-details-quantity field">
          <label htmlFor={quantityId}>
            Quantity ({product.unit})
          </label>

          <input
            id={quantityId}
            type="number"
            min="0.01"
            max={product.quantity}
            step="0.01"
            value={quantity}
            onChange={(event) => {
              setQuantity(event.target.value);
              setMessage('');
            }}
          />

          <p className="product-details-hint">
            Maximum available: {stockLabel(product.quantity, product.unit)}
          </p>
        </div>

        {message && (
          <p className="product-details-message" role="status">
            {message}
          </p>
        )}

        <p className="product-details-note">
          Available stock can change while you browse. Final price and stock
          are checked at checkout.
        </p>

        <div className="product-details-actions">
          <button
            type="button"
            className="btn btn-ghost"
            onClick={onClose}
          >
            Close
          </button>

          <button
            type="button"
            className="btn btn-primary"
            onClick={handleAdd}
            disabled={Number(product.quantity) <= 0}
          >
            Add to Cart
          </button>
        </div>
      </div>
    </dialog>
  );
}
