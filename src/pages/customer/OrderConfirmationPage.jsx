
import { Link, useLocation } from 'react-router-dom';
import { formatPeso } from '../../lib/format.js';
import './order-confirmation-page.css';

export default function OrderConfirmationPage() {
  const { state } = useLocation();
  const orders = Array.isArray(state?.orders) ? state.orders : [];

  return (
    <main className="order-confirmation-page">
      <section className="confirmation-panel">
        <div className="confirmation-success-icon" aria-hidden="true">
          <span>✓</span>
        </div>

        <p className="confirmation-eyebrow">AGRIHUB · CUSTOMER</p>

        <h1 className="confirmation-title">
          Order placed<span>.</span>
        </h1>

        <p className="confirmation-description">
          Your Cash on Delivery order{orders.length === 1 ? ' has' : 's have'}{' '}
          been successfully submitted. Each farm has its own order and shipping
          fee.
        </p>

        {orders.length > 0 ? (
          <div className="confirmation-orders">
            <div className="confirmation-section-heading">
              <div>
                <p className="confirmation-label">ORDER SUMMARY</p>
                <h2>Your submitted orders</h2>
              </div>
              <span className="confirmation-order-count">
                {orders.length} {orders.length === 1 ? 'ORDER' : 'ORDERS'}
              </span>
            </div>

            <div className="confirmation-order-list">
              {orders.map((order) => (
                <div
                  className="confirmation-order-item"
                  key={order.order_id}
                >
                  <div className="confirmation-order-info">
                    <span className="confirmation-order-icon">🌾</span>
                    <div>
                      <span className="confirmation-order-caption">
                        ORDER REFERENCE
                      </span>
                      <strong>
                        #{String(order.order_id).slice(0, 8).toUpperCase()}
                      </strong>
                    </div>
                  </div>

                  <div className="confirmation-order-total">
                    <span>Order total</span>
                    <strong>{formatPeso(order.total)}</strong>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="confirmation-empty-notice">
            <span>ℹ️</span>
            <p>
              This confirmation view was refreshed or opened directly. Check
              your order history for the latest status.
            </p>
          </div>
        )}

        <div className="confirmation-payment">
          <span className="confirmation-payment-icon">💵</span>
          <div>
            <strong>Cash on Delivery</strong>
            <p>Pay when your order arrives.</p>
          </div>
          <span className="confirmation-payment-status">SELECTED</span>
        </div>

        <div className="confirmation-actions">
          <Link
            className="confirmation-primary-button"
            to="/customer/orders"
          >
            View my orders <span>→</span>
          </Link>

          <Link
            className="confirmation-secondary-button"
            to="/customer/marketplace"
          >
            Continue shopping
          </Link>
        </div>

        <p className="confirmation-footer">
          Thank you for supporting local farmers. ❤️
        </p>
      </section>
    </main>
  );
}
