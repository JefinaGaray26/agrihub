// Pure helpers that turn rows already read from the database into dashboard numbers.
// Nothing here talks to the database, so every function can be tested on its own.
import { classifyStock } from './stock.js';

// Statuses in which an order is accepted by the farmer but not yet finished.
export const IN_PROGRESS_STATUSES = ['confirmed', 'preparing', 'out_for_delivery'];

// Items subtotal + shipping fee, the same rule the order screens use.
export function orderTotal(order) {
  const subtotal = (order?.order_items || []).reduce(
    (sum, item) => sum + Number(item.quantity) * Number(item.unit_price),
    0,
  );
  const shipping = Number(order?.shipping_fee || 0);
  const total = subtotal + (Number.isFinite(shipping) ? shipping : 0);
  return Number.isFinite(total) ? total : 0;
}

// Counts orders by status. "paidTotal" is the money recorded as received (Cash on Delivery
// confirmed by the farmer), "openTotal" is the cash still to be collected on unfinished orders.
export function summarizeOrders(orders) {
  const summary = {
    total: 0,
    pending: 0,
    inProgress: 0,
    completed: 0,
    cancelled: 0,
    paidTotal: 0,
    openTotal: 0,
  };

  for (const order of orders || []) {
    summary.total += 1;

    if (order.status === 'pending') summary.pending += 1;
    else if (IN_PROGRESS_STATUSES.includes(order.status)) summary.inProgress += 1;
    else if (order.status === 'completed') summary.completed += 1;
    else if (order.status === 'cancelled') summary.cancelled += 1;

    if (order.status !== 'cancelled' && order.payment_status === 'paid') {
      summary.paidTotal += orderTotal(order);
    }

    // Still to be collected in cash: not finished and not yet recorded as paid.
    if (
      order.payment_status !== 'paid' &&
      (order.status === 'pending' || IN_PROGRESS_STATUSES.includes(order.status))
    ) {
      summary.openTotal += orderTotal(order);
    }
  }

  return summary;
}

// Counts low-stock and out-of-stock rows, using the one stock rule used everywhere else.
export function summarizeInventory(rows) {
  const counts = { total: 0, ok: 0, low: 0, out: 0, unknown: 0 };

  for (const row of rows || []) {
    counts.total += 1;
    const status = classifyStock(row.quantity_available, row.low_stock_threshold);
    counts[status] += 1;
  }

  return counts;
}

// The newest orders first, limited to "count".
export function newestOrders(orders, count) {
  return [...(orders || [])]
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    .slice(0, count);
}
