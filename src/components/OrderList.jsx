
import { useMemo, useRef, useState } from 'react';
import Alert from './Alert.jsx';
import ConfirmDialog from './ConfirmDialog.jsx';
import InlineLoader from './InlineLoader.jsx';
import StatusBadge from './StatusBadge.jsx';
import {
  advanceOrder,
  cancelOrder,
  confirmCodPayment,
  listOrders,
} from '../lib/orderData.js';
import {
  formatDateTime,
  formatPeso,
  formatQuantity,
} from '../lib/format.js';
import { useLoad } from '../lib/useLoad.js';
import './order-list.css';

const STATUS_KIND = {
  pending: 'warning',
  confirmed: 'neutral',
  preparing: 'neutral',
  out_for_delivery: 'neutral',
  completed: 'success',
  cancelled: 'danger',
};

const NEXT_STATUS = {
  pending: 'confirmed',
  confirmed: 'preparing',
  preparing: 'out_for_delivery',
  out_for_delivery: 'completed',
};

const STATUS_LABEL = {
  pending: 'Pending',
  confirmed: 'Confirmed',
  preparing: 'Preparing',
  out_for_delivery: 'Out for delivery',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

const PAGE_SIZE = 8;

export default function OrderList({ role, userId }) {
  const {
    data: orders,
    loading,
    error,
    reload,
  } = useLoad(() => listOrders({ role, userId }), [role, userId]);

  const [actionError, setActionError] = useState('');
  const [busyId, setBusyId] = useState('');
  const [cancelTarget, setCancelTarget] = useState(null);
  const [paymentTarget, setPaymentTarget] = useState(null);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);

  const actionLockRef = useRef(false);

  const allOrders = useMemo(() => orders || [], [orders]);

  const filteredOrders = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();

    return allOrders.filter((order) => {
      const farmName =
        order.party?.farm_name ||
        order.party?.full_name ||
        '';

      const matchesStatus =
        statusFilter === 'all' || order.status === statusFilter;

      const customerName = order.customerProfile?.full_name || '';

      const matchesSearch =
        !query ||
        String(order.id || '').toLowerCase().includes(query) ||
        farmName.toLowerCase().includes(query) ||
        customerName.toLowerCase().includes(query) ||
        (order.order_items || []).some((item) =>
          (item.product?.name || '').toLowerCase().includes(query)
        );

      return matchesStatus && matchesSearch;
    });
  }, [allOrders, searchTerm, statusFilter]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredOrders.length / PAGE_SIZE)
  );

  const currentPage = Math.min(page, totalPages);

  const paginatedOrders = filteredOrders.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const groupedOrders = useMemo(() => {
    const groups = new Map();

    paginatedOrders.forEach((order) => {
      const partyName =
        order.party?.farm_name ||
        order.party?.full_name ||
        (role === 'customer' || role === 'admin' ? 'Farm' : 'Customer');

      const groupKey = partyName.trim() || 'Other orders';

      if (!groups.has(groupKey)) {
        groups.set(groupKey, []);
      }

      groups.get(groupKey).push(order);
    });

    return Array.from(groups.entries());
  }, [paginatedOrders, role]);

  function handleSearch(value) {
    setSearchTerm(value);
    setPage(1);
  }

  function handleStatusFilter(value) {
    setStatusFilter(value);
    setPage(1);
  }

  async function runAction(order, action) {
    if (!order || actionLockRef.current) return;

    actionLockRef.current = true;
    setActionError('');
    setBusyId(order.id);

    try {
      if (action === 'cancel') {
        await cancelOrder(
          order.id,
          role === 'farmer'
            ? 'Seller cancelled due to a fulfillment issue.'
            : 'Customer requested cancellation.'
        );
      } else if (action === 'payment') {
        await confirmCodPayment(order.id);
      } else if (action === 'advance') {
        const nextStatus = NEXT_STATUS[order.status];

        if (!nextStatus) {
          throw new Error('No valid next status for this order.');
        }

        await advanceOrder(order.id, nextStatus);
      } else {
        throw new Error('Unknown order action.');
      }

      await reload();
      setSelectedOrder(null);
    } catch (actionFailure) {
      setActionError(
        `Could not update order ${order.id.slice(0, 8)}. ${actionFailure.message}`
      );
    } finally {
      actionLockRef.current = false;
      setBusyId('');
    }
  }

  function getOrderSubtotal(order) {
    return (order.order_items || []).reduce(
      (sum, item) =>
        sum + Number(item.quantity) * Number(item.unit_price),
      0
    );
  }

  function getOrderTotal(order) {
    return getOrderSubtotal(order) + Number(order.shipping_fee || 0);
  }

  if (loading && !orders) {
    return (
      <div className="order-list">
        <InlineLoader label="Loading orders…" />
      </div>
    );
  }

  if (error && !orders) {
    return (
      <div className="order-list order-list-stack">
        <Alert kind="error">{error}</Alert>
        <button
          className="btn btn-ghost"
          type="button"
          onClick={reload}
          disabled={loading}
        >
          {loading ? 'Refreshing orders…' : 'Try again'}
        </button>
      </div>
    );
  }

  if (!allOrders.length) {
    return (
      <div className="order-list">
        <div className="order-empty-state">
          <div className="order-empty-icon">📦</div>
          <h2 className="h3">No orders yet</h2>
          <p>Orders will appear here after checkout.</p>
          <button
            className="btn btn-ghost"
            type="button"
            onClick={reload}
            disabled={loading}
          >
            {loading ? 'Refreshing orders…' : 'Refresh orders'}
          </button>
          {error && <Alert kind="error">{error}</Alert>}
        </div>
      </div>
    );
  }

  const selectedSubtotal = selectedOrder
    ? getOrderSubtotal(selectedOrder)
    : 0;

  const selectedShipping = Number(selectedOrder?.shipping_fee || 0);

  const selectedAddress =
    selectedOrder?.delivery_address_snapshot || {};

  const canCustomerCancel =
    selectedOrder &&
    role === 'customer' &&
    selectedOrder.status === 'pending' &&
    selectedOrder.payment_status === 'unpaid';

  return (
    <div className="order-list">
      {actionError && <Alert kind="error">{actionError}</Alert>}
      {error && <Alert kind="error">{error}</Alert>}

      <div className="orders-toolbar">
        <div className="orders-toolbar-heading">
          <div>
            <span className="orders-eyebrow">ORDER MANAGEMENT</span>
            <h2>
              {role === 'customer'
                ? 'Your Orders'
                : role === 'admin'
                  ? 'Platform Orders'
                  : 'Customer Orders'}
            </h2>
            <p>
              {filteredOrders.length} {filteredOrders.length === 1 ? 'order' : 'orders'} found
            </p>
          </div>

          <button
            className="btn btn-ghost"
            type="button"
            onClick={reload}
            disabled={loading}
          >
            {loading ? 'Refreshing…' : '↻ Refresh'}
          </button>
        </div>

        <div className="orders-filter-row">
          <label className="orders-search">
            <span aria-hidden="true">⌕</span>
            <input
              type="search"
              value={searchTerm}
              onChange={(event) => handleSearch(event.target.value)}
              placeholder={
                role === 'admin'
                  ? 'Search order ID, farm, customer, or product...'
                  : 'Search order ID, farm, or product...'
              }
              aria-label="Search orders"
            />
          </label>

          <select
            className="orders-status-filter"
            value={statusFilter}
            onChange={(event) => handleStatusFilter(event.target.value)}
            aria-label="Filter orders by status"
          >
            <option value="all">All statuses</option>
            <option value="pending">Pending</option>
            <option value="confirmed">Confirmed</option>
            <option value="preparing">Preparing</option>
            <option value="out_for_delivery">Out for delivery</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      {loading && (
        <p className="order-refresh-message" role="status">
          Refreshing orders…
        </p>
      )}

      {!filteredOrders.length ? (
        <div className="order-empty-state">
          <div className="order-empty-icon">🔎</div>
          <h2 className="h3">No matching orders</h2>
          <p>Try another search term or status filter.</p>
          <button
            className="btn btn-ghost"
            type="button"
            onClick={() => {
              setSearchTerm('');
              setStatusFilter('all');
              setPage(1);
            }}
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div className="order-farm-groups">
          {groupedOrders.map(([groupName, groupItems]) => (
            <section
              className="order-farm-card"
              key={groupName}
            >
              <div className="order-farm-card-header">
                <div className="order-farm-heading">
                  <div className="order-farm-avatar" aria-hidden="true">
                    {role === 'customer' || role === 'admin' ? '🌱' : '👤'}
                  </div>

                  <div>
                    <span className="order-farm-overline">
                      {role === 'customer' || role === 'admin' ? 'FARM' : 'CUSTOMER'}
                    </span>
                    <h3>{groupName}</h3>
                  </div>
                </div>

                <span className="order-farm-count">
                  {groupItems.length} {groupItems.length === 1 ? 'order' : 'orders'}
                </span>
              </div>

              <div className="order-table-wrap">
                <table className="orders-table">
                  <thead>
                    <tr>
                      <th>Order ID</th>
                      <th>Date</th>
                      {role === 'admin' && <th>Customer</th>}
                      <th>Items</th>
                      <th>Status</th>
                      <th>Total</th>
                      <th>Details</th>
                    </tr>
                  </thead>

                  <tbody>
                    {groupItems.map((order) => {
                      const itemCount = (order.order_items || []).length;

                      return (
                        <tr key={order.id}>
                          <td>
                            <strong className="orders-table-id">
                              #{order.id.slice(0, 8).toUpperCase()}
                            </strong>
                          </td>

                          <td className="orders-table-date">
                            {formatDateTime(order.created_at)}
                          </td>

                          {role === 'admin' && (
                            <td>
                              {order.customerProfile?.full_name ||
                                'Customer (name unavailable)'}
                            </td>
                          )}

                          <td>
                            {itemCount} {itemCount === 1 ? 'item' : 'items'}
                          </td>

                          <td>
                            <StatusBadge
                              kind={STATUS_KIND[order.status] || 'neutral'}
                            >
                              {STATUS_LABEL[order.status] || order.status}
                            </StatusBadge>
                          </td>

                          <td>
                            <strong className="orders-table-total">
                              {formatPeso(getOrderTotal(order))}
                            </strong>
                          </td>

                          <td>
                            <button
                              className="orders-view-button"
                              type="button"
                              onClick={() => setSelectedOrder(order)}
                            >
                              View details <span aria-hidden="true">↗</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          ))}
        </div>
      )}

      {filteredOrders.length > PAGE_SIZE && (
        <div className="orders-pagination">
          <span>
            Page {currentPage} of {totalPages}
          </span>

          <div className="orders-pagination-actions">
            <button
              className="orders-page-button"
              type="button"
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              disabled={currentPage === 1}
            >
              ← Previous
            </button>

            <button
              className="orders-page-button"
              type="button"
              onClick={() =>
                setPage((current) => Math.min(totalPages, current + 1))
              }
              disabled={currentPage === totalPages}
            >
              Next →
            </button>
          </div>
        </div>
      )}

      {selectedOrder && (
        <div
          className="order-modal-backdrop"
          onClick={() => setSelectedOrder(null)}
        >
          <section
            className="order-details-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="order-modal-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="order-modal-header">
              <div>
                <span className="orders-eyebrow">ORDER INFORMATION</span>
                <h2 id="order-modal-title">
                  Order #{selectedOrder.id.slice(0, 8).toUpperCase()}
                </h2>
                <p>{formatDateTime(selectedOrder.created_at)}</p>
              </div>

              <button
                className="order-modal-close"
                type="button"
                onClick={() => setSelectedOrder(null)}
                aria-label="Close order details"
              >
                ×
              </button>
            </div>

            <div className="order-modal-status">
              <span>Order status</span>
              <StatusBadge
                kind={STATUS_KIND[selectedOrder.status] || 'neutral'}
              >
                {STATUS_LABEL[selectedOrder.status] || selectedOrder.status}
              </StatusBadge>
            </div>

            <div className="order-modal-content">
              <section className="order-modal-section">
                <h3>🛒 Order Items</h3>

                <div className="order-modal-items">
                  {(selectedOrder.order_items || []).map((item, index) => (
                    <div
                      className="order-modal-item"
                      key={`${selectedOrder.id}-${item.product_id || index}`}
                    >
                      <div>
                        <strong>{item.product?.name || 'Product'}</strong>
                        <span>
                          {formatQuantity(
                            item.quantity,
                            item.product?.unit || ''
                          )}
                        </span>
                      </div>

                      <strong>
                        {formatPeso(
                          Number(item.quantity) * Number(item.unit_price)
                        )}
                      </strong>
                    </div>
                  ))}
                </div>
              </section>

              {role === 'admin' && (
                <section className="order-modal-section">
                  <h3>👥 Buyer and Farm</h3>

                  <div className="order-modal-total-line">
                    <span>Customer</span>
                    <span>
                      {selectedOrder.customerProfile?.full_name ||
                        'Name unavailable'}
                    </span>
                  </div>

                  <div className="order-modal-total-line">
                    <span>Farm</span>
                    <span>
                      {selectedOrder.farmerProfile?.farm_name ||
                        selectedOrder.farmerProfile?.full_name ||
                        'Name unavailable'}
                    </span>
                  </div>

                  {selectedOrder.farmerProfile?.farm_name &&
                    selectedOrder.farmerProfile?.full_name && (
                      <div className="order-modal-total-line">
                        <span>Farmer</span>
                        <span>{selectedOrder.farmerProfile.full_name}</span>
                      </div>
                    )}
                </section>
              )}

              {role !== 'admin' && (
                <DeliveryContactSection order={selectedOrder} role={role} />
              )}

              <section className="order-modal-section">
                <h3>📍 Delivery Address</h3>

                <p className="order-modal-address">
                  {selectedOrder.delivery_address ||
                    'No delivery address available.'}
                </p>

                {selectedAddress.latitude != null &&
                  selectedAddress.longitude != null && (
                    <a
                      className="order-map-link"
                      href={`https://www.openstreetmap.org/?mlat=${encodeURIComponent(selectedAddress.latitude)}&mlon=${encodeURIComponent(selectedAddress.longitude)}#map=16/${encodeURIComponent(selectedAddress.latitude)}/${encodeURIComponent(selectedAddress.longitude)}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      View delivery pin on OpenStreetMap ↗
                    </a>
                  )}
              </section>

              <section className="order-modal-section">
                <h3>🧾 Payment Summary</h3>

                <div className="order-modal-total-line">
                  <span>Items subtotal</span>
                  <span>{formatPeso(selectedSubtotal)}</span>
                </div>

                <div className="order-modal-total-line">
                  <span>Shipping fee</span>
                  <span>{formatPeso(selectedShipping)}</span>
                </div>

                <div className="order-modal-grand-total">
                  <strong>Total (COD)</strong>
                  <strong>
                    {formatPeso(selectedSubtotal + selectedShipping)}
                  </strong>
                </div>
              </section>

              <section className="order-modal-payment">
                <span>💵</span>
                <div>
                  <strong>Cash on Delivery</strong>
                  <p>
                    {selectedOrder.payment_status === 'paid'
                      ? `Paid ${selectedOrder.paid_at ? `on ${formatDateTime(selectedOrder.paid_at)}` : ''}`
                      : 'Payment is still unpaid'}
                  </p>
                </div>
              </section>

              {selectedOrder.cancel_reason && (
                <p className="order-cancel-reason">
                  Cancellation reason: {selectedOrder.cancel_reason}
                </p>
              )}

              {role === 'farmer' && (
                <div className="order-modal-actions">
                  {NEXT_STATUS[selectedOrder.status] && (
                    <button
                      className="btn btn-primary"
                      type="button"
                      disabled={Boolean(busyId)}
                      onClick={() => runAction(selectedOrder, 'advance')}
                    >
                      {busyId === selectedOrder.id
                        ? 'Updating…'
                        : `Mark ${STATUS_LABEL[NEXT_STATUS[selectedOrder.status]]}`}
                    </button>
                  )}

                  {['out_for_delivery', 'completed'].includes(selectedOrder.status) &&
                    selectedOrder.payment_status === 'unpaid' && (
                      <button
                        className="btn btn-ghost"
                        type="button"
                        disabled={Boolean(busyId)}
                        onClick={() => setPaymentTarget(selectedOrder)}
                      >
                        Confirm COD payment received
                      </button>
                    )}

                  {!['completed', 'cancelled'].includes(selectedOrder.status) &&
                    selectedOrder.payment_status === 'unpaid' && (
                      <button
                        className="btn btn-danger"
                        type="button"
                        disabled={Boolean(busyId)}
                        onClick={() => setCancelTarget(selectedOrder)}
                      >
                        Cancel order
                      </button>
                    )}
                </div>
              )}

              {canCustomerCancel && (
                <div className="order-modal-actions">
                  <button
                    className="btn btn-danger"
                    type="button"
                    disabled={Boolean(busyId)}
                    onClick={() => setCancelTarget(selectedOrder)}
                  >
                    Cancel order
                  </button>
                </div>
              )}
            </div>
          </section>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title="Cancel this order?"
        confirmLabel="Cancel order"
        danger
        busy={Boolean(busyId)}
        onConfirm={async () => {
          const target = cancelTarget;
          setCancelTarget(null);
          await runAction(target, 'cancel');
        }}
        onCancel={() => setCancelTarget(null)}
      >
        <p>
          The database will verify the order status and payment status.
          If cancellation is allowed, the existing stock ledger will
          restore the ordered quantities.
        </p>
      </ConfirmDialog>

      <ConfirmDialog
        open={Boolean(paymentTarget)}
        title="Confirm COD payment received?"
        confirmLabel="Confirm payment"
        busy={Boolean(busyId)}
        onConfirm={async () => {
          const target = paymentTarget;
          setPaymentTarget(null);
          await runAction(target, 'payment');
        }}
        onCancel={() => setPaymentTarget(null)}
      >
        <p>
          Only confirm after the customer has actually paid you in cash.
          This records the order as paid.
        </p>
      </ConfirmDialog>
    </div>
  );
}

// Who receives the delivery. The database function get_order_delivery_contacts() decides
// who may see this: customers see their own orders, and a farmer sees it only after the
// order is confirmed (confirmed, preparing or out for delivery). Anything else comes back
// empty, and this section then explains why instead of showing blanks.
function DeliveryContactSection({ order, role }) {
  const name = order.deliveryContact?.recipient_name;
  const phone = order.deliveryContact?.phone;

  return (
    <section className="order-modal-section">
      <h3>👤 Delivery Recipient</h3>

      {name || phone ? (
        <>
          <div className="order-modal-total-line">
            <span>Name</span>
            <span>{name || '—'}</span>
          </div>

          <div className="order-modal-total-line">
            <span>Phone</span>
            <span>{phone || '—'}</span>
          </div>
        </>
      ) : (
        <p className="order-modal-address">
          {role === 'farmer' && order.status === 'pending'
            ? 'The recipient name and phone are shown after you confirm this order.'
            : role === 'farmer' && order.status === 'cancelled'
              ? 'Recipient details are not available for a cancelled order.'
              : role === 'farmer' && order.status === 'completed'
                ? 'Recipient details are only shown while an order is being fulfilled.'
                : 'No recipient details are available for this order.'}
        </p>
      )}
    </section>
  );
}
