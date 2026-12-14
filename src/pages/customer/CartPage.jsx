
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useCart } from '../../cart/useCart.js';
import Alert from '../../components/Alert.jsx';
import ConfirmDialog from '../../components/ConfirmDialog.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import InlineLoader from '../../components/InlineLoader.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { formatCents, groupByFarm, groupsTotalCents } from '../../lib/cart.js';
import { evaluateCart, summarizeEvaluation } from '../../lib/cartCheck.js';
import { checkAvailability } from '../../lib/customerData.js';
import { formatPeso, formatQuantity } from '../../lib/format.js';
import { useLoad } from '../../lib/useLoad.js';
import './cart-page.css';

export default function CartPage() {
  const cart = useCart();
  const { lines } = cart;
  const [confirmClear, setConfirmClear] = useState(false);

  const idsKey = useMemo(
    () => lines.map((line) => line.productId).sort().join(','),
    [lines],
  );

  const {
    data: scan,
    loading,
    error,
    reload,
  } = useLoad(() => checkAvailability(lines), [idsKey]);

  const evaluations = useMemo(
    () => (scan ? evaluateCart(lines, scan) : []),
    [lines, scan],
  );

  const evaluationById = useMemo(
    () => Object.fromEntries(
      evaluations.map((item) => [item.productId, item]),
    ),
    [evaluations],
  );

  const summary = summarizeEvaluation(evaluations);

  const priceFor = (line) => {
    const found = scan ? scan.found[line.productId] : null;
    return found ? Number(found.price) : line.price;
  };

  const counts = (line) => {
    const item = evaluationById[line.productId];
    return !item || item.status !== 'unavailable';
  };

  const groups = groupByFarm(lines, { priceFor, counts });
  const totalCents = groupsTotalCents(groups);

  if (lines.length === 0) {
    return (
      <div className="cart-page">
        <div className="cart-page-header">
          <div>
            <p className="cart-eyebrow">CUSTOMER MARKETPLACE</p>
            <h1 className="cart-title">Your Cart</h1>
            <p className="cart-subtitle">
              Your selected farm-fresh products will appear here.
            </p>
          </div>
        </div>

        <section className="cart-empty-panel">
          <div className="cart-empty-icon" aria-hidden="true">🛒</div>
          <p className="cart-eyebrow">READY WHEN YOU ARE</p>
          <h2>Your cart is empty</h2>
          <p>
            Discover fresh products from local farmers and add your favorites
            to your cart.
          </p>
          <Link className="btn btn-primary" to="/customer/marketplace">
            Browse marketplace
          </Link>
        </section>
      </div>
    );
  }

  return (
    <div className="cart-page">
      <header className="cart-page-header">
        <div>
          <p className="cart-eyebrow">CUSTOMER MARKETPLACE</p>
          <h1 className="cart-title">Your Cart</h1>
          <p className="cart-subtitle">
            Review your products, check availability, and prepare your order.
          </p>
        </div>

        <div className="cart-header-actions">
          <Link className="btn btn-ghost" to="/customer/marketplace">
            Continue shopping
          </Link>

          <button
            type="button"
            className="btn btn-ghost"
            onClick={reload}
            disabled={loading}
          >
            {loading ? 'Checking…' : '↻ Check availability'}
          </button>
        </div>
      </header>

      <div className="cart-content">
        <div className="cart-main-column">
          {loading && (
            <div className="cart-message-panel">
              <InlineLoader label="Checking product availability…" />
            </div>
          )}

          {error && (
            <div className="cart-alert">
              <Alert kind="error">
                Availability could not be checked. {error} Your cart is safe,
                and the numbers below are the last ones we saw.
              </Alert>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={reload}
              >
                Try again
              </button>
            </div>
          )}

          {scan && !loading && !error && (
            <Alert kind="info">
              Availability check completed. Review the stock and price status
              shown for each product below.
            </Alert>
          )}

          {scan && summary.unavailable > 0 && (
            <Alert kind="error">
              {summary.unavailable} product
              {summary.unavailable === 1 ? ' is' : 's are'}
              {' '}no longer available. Remove
              {summary.unavailable === 1 ? ' it' : ' them'} from your cart.
            </Alert>
          )}

          {scan && summary.lowStock > 0 && (
            <Alert kind="error">
              Not enough stock for {summary.lowStock} product
              {summary.lowStock === 1 ? '' : 's'}. Lower the quantity
              {summary.lowStock === 1 ? '' : 's'} to what is available.
            </Alert>
          )}

          {scan && summary.priceChanged > 0 && (
            <Alert kind="info">
              The price changed for {summary.priceChanged} product
              {summary.priceChanged === 1 ? '' : 's'}.{' '}
              <button
                type="button"
                className="link-button"
                onClick={() => cart.refreshSnapshots(scan.found)}
              >
                Accept the new prices
              </button>
            </Alert>
          )}

          {scan && summary.unchecked > 0 && (
            <Alert kind="info">
              {summary.unchecked} product
              {summary.unchecked === 1 ? '' : 's'} could not be checked.
              The final check happens when you place the order.
            </Alert>
          )}

          <div className="cart-section-heading">
            <div>
              <p className="cart-eyebrow">YOUR SELECTION</p>
              <h2>Cart items</h2>
            </div>
            <span className="cart-item-count">
              {lines.length} {lines.length === 1 ? 'product' : 'products'}
            </span>
          </div>

          {groups.map((group) => (
            <section
              key={group.label}
              className="cart-farm-card"
              aria-label={`Products from ${group.label}`}
            >
              <div className="cart-farm-heading">
                <div className="cart-farm-icon" aria-hidden="true">🌾</div>
                <div>
                  <p className="cart-farm-label">SUPPLIER FARM</p>
                  <h3>{group.label}</h3>
                </div>
              </div>

              <ul className="plain-list cart-lines">
                {group.lines.map((line) => (
                  <CartLine
                    key={line.productId}
                    line={line}
                    evaluation={evaluationById[line.productId]}
                    price={priceFor(line)}
                    onQuantity={(quantity) =>
                      cart.setQuantity(line.productId, quantity)
                    }
                    onRemove={() => cart.remove(line.productId)}
                  />
                ))}
              </ul>

              <div className="cart-farm-subtotal">
                <span>Estimated farm subtotal</span>
                <strong>{formatCents(group.subtotalCents)}</strong>
              </div>
            </section>
          ))}
        </div>

        <aside className="cart-summary-column">
          <section className="cart-summary-card" aria-label="Cart summary">
            <p className="cart-eyebrow">ORDER OVERVIEW</p>
            <h2>Order Summary</h2>

            <div className="cart-summary-row">
              <span>Products</span>
              <strong>{lines.length}</strong>
            </div>

            <div className="cart-summary-row">
              <span>Farm suppliers</span>
              <strong>{groups.length}</strong>
            </div>

            <div className="cart-summary-divider" />

            <div className="cart-grand-total">
              <span>Estimated total</span>
              <strong>{formatCents(totalCents)}</strong>
            </div>

            <p className="cart-summary-note">
              {groups.length === 1
                ? 'Your order will go to 1 farm.'
                : `Your cart has products from ${groups.length} farms, so it will become ${groups.length} separate orders (about; farms with the same name look merged here).`}
            </p>

            <p className="cart-summary-note">
              Prices and stock are estimates. The system confirms the real
              price, stock, and shipping rates when you place the order.
              Payment is Cash on Delivery.
            </p>

            <div className="cart-payment-note">
              <span aria-hidden="true">💵</span>
              <div>
                <strong>Cash on Delivery</strong>
                <small>Pay when your order arrives.</small>
              </div>
            </div>

            <Link className="btn btn-primary cart-checkout-button" to="/customer/checkout">
              Proceed to checkout
            </Link>

            <button
              type="button"
              className="btn btn-ghost cart-clear-button"
              onClick={() => setConfirmClear(true)}
            >
              Empty cart
            </button>
          </section>

          <div className="cart-security-note">
            <span aria-hidden="true">🛡️</span>
            <p>Your cart is saved while you review your order.</p>
          </div>
        </aside>
      </div>

      <ConfirmDialog
        open={confirmClear}
        title="Empty your cart?"
        confirmLabel="Empty cart"
        danger
        onConfirm={() => {
          cart.clear();
          setConfirmClear(false);
        }}
        onCancel={() => setConfirmClear(false)}
      >
        <p>All products will be removed from your cart. Nothing has been ordered.</p>
      </ConfirmDialog>
    </div>
  );
}

const STATUS_BADGE = {
  unavailable: { kind: 'danger', label: 'No longer available' },
  low_stock: { kind: 'warning', label: 'Not enough stock' },
  price_changed: { kind: 'warning', label: 'Price changed' },
  unchecked: { kind: 'neutral', label: 'Could not be checked' },
};

function CartLine({ line, evaluation, price, onQuantity, onRemove }) {
  const status = evaluation ? evaluation.status : 'ok';
  const badge = STATUS_BADGE[status];
  const priceChanged =
    evaluation && evaluation.issues.includes('price_changed');

  return (
    <li className="cart-line">
      <div className="cart-line-main">
        <p className="cart-line-name">{line.name}</p>

        <p className="cart-line-price">
          {priceChanged ? (
            <>
              <s>{formatPeso(line.price)}</s> {formatPeso(price)} per {line.unit}
            </>
          ) : (
            <>
              {formatPeso(price)} per {line.unit}
            </>
          )}
        </p>

        {badge && (
          <StatusBadge kind={badge.kind}>
            {badge.label}
          </StatusBadge>
        )}

        {status === 'unavailable' && (
          <p className="field-hint">
            It was unlisted, sold out, or its farm is not active.
            Please remove it.
          </p>
        )}

        {evaluation && evaluation.issues.includes('low_stock') && (
          <p className="field-hint">
            Only {formatQuantity(evaluation.available, line.unit)} available.{' '}
            {evaluation.available > 0 && (
              <button
                type="button"
                className="link-button"
                onClick={() => onQuantity(String(evaluation.available))}
              >
                Set to {formatQuantity(evaluation.available, line.unit)}
              </button>
            )}
          </p>
        )}
      </div>

      <div className="cart-line-controls">
        <QuantityEditor
          key={line.quantity}
          line={line}
          onQuantity={onQuantity}
        />

        <button
          type="button"
          className="btn btn-ghost btn-sm cart-remove-button"
          onClick={onRemove}
          aria-label={`Remove ${line.name} from cart`}
        >
          Remove
        </button>
      </div>
    </li>
  );
}

function QuantityEditor({ line, onQuantity }) {
  const [text, setText] = useState(String(line.quantity));
  const [error, setError] = useState('');

  function save() {
    if (text.trim() === String(line.quantity)) {
      return;
    }

    const result = onQuantity(text);
    setError(result.error);
  }

  return (
    <div className="qty-editor cart-qty-editor">
      <label
        className="visually-hidden"
        htmlFor={`qty-${line.productId}`}
      >
        Quantity of {line.name} in {line.unit}
      </label>

      <input
        id={`qty-${line.productId}`}
        type="text"
        inputMode="decimal"
        value={text}
        onChange={(event) => {
          setText(event.target.value);
          setError('');
        }}
        onBlur={save}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault();
            save();
          }
        }}
        aria-invalid={Boolean(error)}
      />

      <span className="muted">{line.unit}</span>
      {error && <p className="field-error">{error}</p>}
    </div>
  );
}
