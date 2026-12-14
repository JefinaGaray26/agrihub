
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../../cart/useCart.js';
import { useAuth } from '../../auth/useAuth.js';
import Alert from '../../components/Alert.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import FormField from '../../components/FormField.jsx';
import InlineLoader from '../../components/InlineLoader.jsx';
import { formatCents } from '../../lib/cart.js';
import {
  listMyAddresses,
  checkoutCart,
  previewCheckout,
} from '../../lib/orderData.js';
import { formatPeso, formatQuantity } from '../../lib/format.js';
import { useLoad } from '../../lib/useLoad.js';
import './checkout-page.css';

function requestId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();

  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = Math.random() * 16 | 0;
    return (c === 'x' ? r : (r & 3 | 8)).toString(16);
  });
}

function readPending(key) {
  try {
    const value = JSON.parse(window.sessionStorage.getItem(key) || 'null');
    return value && typeof value.requestId === 'string' && Array.isArray(value.items)
      ? value
      : null;
  } catch {
    return null;
  }
}

function writePending(key, value) {
  try {
    window.sessionStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function clearPending(key) {
  try {
    window.sessionStorage.removeItem(key);
  } catch {
    // Session storage may be blocked.
  }
}

export default function CheckoutPage() {
  const cart = useCart();
  const { profile } = useAuth();
  const navigate = useNavigate();

  const {
    data: addresses,
    loading,
    error,
    reload,
  } = useLoad(listMyAddresses, []);

  const pendingStorageKey = `agrihub.pending-checkout.v1.${profile.id}`;

  const [pendingCheckout, setPendingCheckout] = useState(
    () => readPending(pendingStorageKey),
  );
  const [pendingStored, setPendingStored] = useState(
    () => Boolean(readPending(pendingStorageKey)),
  );
  const [addressId, setAddressId] = useState('');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const [shippingPreview, setShippingPreview] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState('');

  const checkoutItems = pendingCheckout?.items || cart.lines;

  const selectedAddressId =
    pendingCheckout?.addressId ||
    addressId ||
    addresses?.find((item) => item.is_default)?.id ||
    addresses?.[0]?.id ||
    '';

  const checkoutNotes = pendingCheckout ? pendingCheckout.notes : notes;

  const previewItems = useMemo(
    () => checkoutItems.map((item) => ({
      productId: item.productId,
      quantity: item.quantity,
    })),
    [checkoutItems],
  );

  const farmGroups = useMemo(() => {
    const grouped = new Map();

    for (const line of checkoutItems) {
      const key = line.farmerId || line.farmName || 'farm';

      if (!grouped.has(key)) {
        grouped.set(key, {
          name: line.farmName || 'Farm',
          subtotal: 0,
          lines: [],
        });
      }

      const group = grouped.get(key);
      group.subtotal += Math.round(
        Number(line.price) * Number(line.quantity) * 100,
      );
      group.lines.push(line);
    }

    return [...grouped.values()];
  }, [checkoutItems]);

  useEffect(() => {
    let cancelled = false;

    async function loadShippingPreview() {
      setShippingPreview(null);
      setPreviewError('');

      if (!selectedAddressId || !previewItems.length) {
        setPreviewLoading(false);
        return;
      }

      setPreviewLoading(true);

      try {
        const result = await previewCheckout({
          items: previewItems,
          addressId: selectedAddressId,
        });

        if (!Array.isArray(result) || result.length === 0) {
          throw new Error('No shipping preview was returned.');
        }

        if (!cancelled) {
          setShippingPreview(result);
        }
      } catch (previewError) {
        if (!cancelled) {
          setPreviewError(previewError.message || 'Unable to calculate shipping fees.');
        }
      } finally {
        if (!cancelled) {
          setPreviewLoading(false);
        }
      }
    }

    loadShippingPreview();

    return () => {
      cancelled = true;
    };
  }, [previewItems, selectedAddressId]);

  const grandTotal = shippingPreview
    ? shippingPreview.reduce((sum, farm) => sum + Number(farm.total || 0), 0)
    : 0;

  async function submit(event) {
    event.preventDefault();
    setErrorMessage('');

    if (!selectedAddressId) {
      return setErrorMessage('Please select a delivery address.');
    }

    if (previewLoading || !shippingPreview || previewError) {
      return setErrorMessage(
        'Please wait for a successful shipping fee preview before placing your order.',
      );
    }

    setBusy(true);

    let pending = pendingCheckout;
    let pendingPersisted = pendingStored;

    if (!pending) {
      pending = {
        requestId: requestId(),
        addressId: selectedAddressId,
        notes,
        items: cart.lines.map((line) => ({
          productId: line.productId,
          quantity: line.quantity,
          name: line.name,
          unit: line.unit,
          price: line.price,
          farmName: line.farmName,
        })),
      };

      setPendingCheckout(pending);
      pendingPersisted = writePending(pendingStorageKey, pending);
      setPendingStored(pendingPersisted);
    }

    try {
      const orders = await checkoutCart({
        items: pending.items,
        addressId: pending.addressId,
        notes: pending.notes,
        requestId: pending.requestId,
      });

      clearPending(pendingStorageKey);
      setPendingCheckout(null);
      setPendingStored(false);

      for (const item of pending.items) {
        const current = cart.lines.find(
          (line) => line.productId === item.productId,
        );

        if (!current) continue;

        const remaining =
          Number(current.quantity) - Number(item.quantity);

        if (remaining > 0) {
          cart.setQuantity(item.productId, String(remaining));
        } else {
          cart.remove(item.productId);
        }
      }

      navigate('/customer/order-confirmation', {
        replace: true,
        state: { orders },
      });
    } catch (checkoutError) {
      setErrorMessage(
        `${checkoutError.message} ${
          pendingPersisted
            ? 'The checkout request is saved for this browser session.'
            : 'Your browser could not save this checkout request. Do not submit a new checkout until you have checked Order history.'
        } Check Order history before doing anything else; if no order exists, retry this same request so it cannot create duplicate orders.`,
      );
    } finally {
      setBusy(false);
    }
  }

  if (!checkoutItems.length) {
    return (
      <div className="checkout-page">
        <header className="checkout-page-header">
          <div>
            <p className="checkout-eyebrow">CUSTOMER MARKETPLACE</p>
            <h1 className="checkout-title">Checkout</h1>
          </div>
        </header>

        <section className="checkout-empty-panel">
          <div className="checkout-empty-icon" aria-hidden="true">🛒</div>
          <h2>Your cart is empty</h2>
          <p>Add products before checking out.</p>
          <Link className="btn btn-primary" to="/customer/marketplace">
            Browse marketplace
          </Link>
        </section>
      </div>
    );
  }

  return (
    <div className="checkout-page">
      <header className="checkout-page-header">
        <div>
          <p className="checkout-eyebrow">CUSTOMER MARKETPLACE</p>
          <h1 className="checkout-title">Checkout</h1>
          <p className="checkout-subtitle">
            Confirm your delivery details and review your order before placing it.
          </p>
        </div>

        <div className="checkout-cod-header">
          <span aria-hidden="true">💵</span>
          <div>
            <strong>Cash on Delivery</strong>
            <small>Available payment method</small>
          </div>
        </div>
      </header>

      {pendingCheckout && (
        <div className="checkout-notice">
          <Alert kind="info">
            A previous checkout attempt is awaiting confirmation. This page
            will retry the same saved request ID and original cart contents;
            do not start a different checkout until you have checked Order history.
          </Alert>
        </div>
      )}

      {errorMessage && (
        <div className="checkout-notice">
          <Alert kind="error">{errorMessage}</Alert>
        </div>
      )}

      {loading && (
        <div className="checkout-loading">
          <InlineLoader label="Loading your delivery addresses…" />
        </div>
      )}

      {error && (
        <div className="checkout-notice">
          <Alert kind="error">
            Could not load addresses. {error}{' '}
            <button
              type="button"
              className="link-button"
              onClick={reload}
            >
              Try again
            </button>
          </Alert>
        </div>
      )}

      {!loading && addresses?.length === 0 && (
        <section className="checkout-empty-panel">
          <div className="checkout-empty-icon" aria-hidden="true">📍</div>
          <h2>Add a delivery address first</h2>
          <p>Checkout needs a saved recipient and destination.</p>
          <Link className="btn btn-primary" to="/customer/addresses">
            Manage delivery addresses
          </Link>
        </section>
      )}

      {addresses?.length > 0 && (
        <form className="checkout-layout" onSubmit={submit}>
          <div className="checkout-main">
            <section className="checkout-card">
              <div className="checkout-card-heading">
                <div className="checkout-step">01</div>
                <div>
                  <p className="checkout-eyebrow">DELIVERY DETAILS</p>
                  <h2>Delivery address</h2>
                </div>
                <Link to="/customer/addresses" className="checkout-manage-link">
                  Manage addresses
                </Link>
              </div>

              <FormField
                id="checkout-address"
                label="Deliver to"
                as="select"
                value={selectedAddressId}
                onChange={(event) => setAddressId(event.target.value)}
                disabled={Boolean(pendingCheckout)}
              >
                {addresses.map((address) => (
                  <option key={address.id} value={address.id}>
                    {address.label} — {address.recipient_name},{' '}
                    {address.street_address}, {address.barangay},{' '}
                    {address.city_municipality}, {address.province}
                    {address.is_default ? ' (Default)' : ''}
                  </option>
                ))}
              </FormField>

              <div className="checkout-info-note">
                <span aria-hidden="true">📍</span>
                <p>
                  Shipping fees are calculated using the saved delivery address
                  and each farm's active shipping rate.
                </p>
              </div>
            </section>

            <section className="checkout-card">
              <div className="checkout-card-heading">
                <div className="checkout-step">02</div>
                <div>
                  <p className="checkout-eyebrow">PRODUCTS & SHIPPING</p>
                  <h2>Order summary</h2>
                </div>
              </div>

              <div className="checkout-farm-list">
                {farmGroups.map((group, index) => (
                  <div
                    className="checkout-farm"
                    key={`${group.name}-${index}`}
                  >
                    <div className="checkout-farm-heading">
                      <span aria-hidden="true">🌾</span>
                      <h3>{group.name}</h3>
                    </div>

                    <ul className="plain-list checkout-product-list">
                      {group.lines.map((line) => (
                        <li key={line.productId}>
                          <span className="checkout-product-name">
                            {line.name}
                            <small>
                              {formatQuantity(line.quantity, line.unit)} ×{' '}
                              {formatPeso(line.price)}
                            </small>
                          </span>
                          <strong>
                            {formatPeso(
                              Number(line.price) * Number(line.quantity),
                            )}
                          </strong>
                        </li>
                      ))}
                    </ul>

                    <div className="checkout-subtotal">
                      <span>Estimated subtotal</span>
                      <strong>{formatCents(group.subtotal)}</strong>
                    </div>
                  </div>
                ))}
              </div>

              <div className="checkout-shipping">
                <div className="checkout-shipping-heading">
                  <div>
                    <p className="checkout-eyebrow">DELIVERY COSTS</p>
                    <h3>Shipping fee breakdown</h3>
                  </div>
                  <span aria-hidden="true">🚚</span>
                </div>

                {previewLoading && (
                  <InlineLoader label="Calculating shipping fees…" />
                )}

                {previewError && (
                  <Alert kind="error">
                    Could not calculate shipping fees: {previewError}
                    <p>
                      Check the delivery address, delivery zone, and active
                      shipping rates for every farm.
                    </p>
                  </Alert>
                )}

                {shippingPreview && (
                  <div className="checkout-shipping-results">
                    {shippingPreview.map((farm) => (
                      <div
                        className="checkout-shipping-farm"
                        key={farm.farmer_id}
                      >
                        <div>
                          <strong>{farm.farm_name}</strong>
                          <small>{farm.item_count} product item(s)</small>
                        </div>

                        <div className="checkout-shipping-amounts">
                          <span>Subtotal: {formatPeso(farm.subtotal)}</span>
                          <span>Shipping: {formatPeso(farm.shipping_fee)}</span>
                          <strong>Farm total: {formatPeso(farm.total)}</strong>
                        </div>
                      </div>
                    ))}

                    <div className="checkout-grand-total">
                      <span>Grand total</span>
                      <strong>{formatPeso(grandTotal)}</strong>
                    </div>

                    <p className="checkout-disclaimer">
                      Shipping fees are included in the grand total.
                      Final charges are validated again by the database
                      when you place your order.
                    </p>
                  </div>
                )}
              </div>
            </section>

            <section className="checkout-card checkout-notes-card">
              <div className="checkout-card-heading">
                <div className="checkout-step">03</div>
                <div>
                  <p className="checkout-eyebrow">SPECIAL INSTRUCTIONS</p>
                  <h2>Order notes</h2>
                </div>
              </div>

              <FormField
                id="checkout-notes"
                label="Delivery instructions (optional)"
                as="textarea"
                rows={3}
                value={checkoutNotes}
                onChange={(event) => setNotes(event.target.value)}
                disabled={Boolean(pendingCheckout)}
                placeholder="Add landmarks, directions, or other delivery instructions..."
              />
            </section>
          </div>

          <aside className="checkout-sidebar">
            <section className="checkout-total-card">
              <p className="checkout-eyebrow">FINAL REVIEW</p>
              <h2>Payment summary</h2>

              <div className="checkout-total-row">
                <span>Farm suppliers</span>
                <strong>{farmGroups.length}</strong>
              </div>

              <div className="checkout-total-row">
                <span>Product items</span>
                <strong>{checkoutItems.length}</strong>
              </div>

              <div className="checkout-total-divider" />

              <div className="checkout-total-value">
                <span>Amount to pay</span>
                <strong>
                  {shippingPreview ? formatPeso(grandTotal) : '—'}
                </strong>
              </div>

              <div className="checkout-payment-method">
                <span aria-hidden="true">💵</span>
                <div>
                  <strong>Cash on Delivery</strong>
                  <small>Pay when your order arrives.</small>
                </div>
              </div>

              <button
                type="submit"
                className="btn btn-primary checkout-place-button"
                disabled={
                  busy ||
                  loading ||
                  !addresses?.length ||
                  previewLoading ||
                  !shippingPreview ||
                  Boolean(previewError)
                }
              >
                {busy
                  ? 'Placing order…'
                  : pendingCheckout
                    ? 'Retry saved checkout'
                    : 'Place COD order'}
              </button>

              <Link className="checkout-back-link" to="/customer/cart">
                ← Back to cart
              </Link>

              <p className="checkout-secure-note">
                Your order is validated again before it is confirmed.
              </p>
            </section>
          </aside>
        </form>
      )}
    </div>
  );
}
