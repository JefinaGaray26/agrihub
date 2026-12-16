// Pure helpers for stock: status rules, readable movement labels, totals and number formatting.
// Nothing here talks to the database, so every function can be tested on its own.
import { formatQuantity } from './format.js';

// ----- Stock status -----
// One rule used everywhere (inventory page, dashboard, product list):
//   Out of stock : available quantity is 0 or less
//   Low stock    : available quantity is more than 0 but at or below the low-stock threshold
//   In stock     : everything else
export function classifyStock(quantity, threshold) {
  const available = Number(quantity);
  if (quantity === null || quantity === undefined || quantity === '' || !Number.isFinite(available)) {
    return 'unknown';
  }
  if (available <= 0) {
    return 'out';
  }
  const limit = Number(threshold);
  if (Number.isFinite(limit) && available <= limit) {
    return 'low';
  }
  return 'ok';
}

export const STOCK_STATUS_LABELS = {
  out: 'Out of stock',
  low: 'Low stock',
  ok: 'In stock',
  unknown: 'Unknown',
};

// The matching StatusBadge colour for each status.
export const STOCK_STATUS_KINDS = { out: 'danger', low: 'warning', ok: 'success', unknown: 'neutral' };

// ----- Movement types (the six values allowed by the database CHECK rule) -----
export const MOVEMENT_LABELS = {
  harvest_in: 'Harvest recorded',
  harvest_adjustment: 'Harvest corrected',
  harvest_reversal: 'Harvest voided',
  order_out: 'Sold (order)',
  order_cancel_in: 'Returned (order cancelled)',
  manual_adjustment: 'Manual adjustment',
};

export const MOVEMENT_TYPES = Object.keys(MOVEMENT_LABELS);

// A readable label. An unknown type is made readable instead of breaking the page.
export function movementLabel(type) {
  if (!type) {
    return 'Unknown movement';
  }
  if (MOVEMENT_LABELS[type]) {
    return MOVEMENT_LABELS[type];
  }
  const words = String(type).replace(/_/g, ' ').trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

// Colour for a movement: stock going up is green, going down is red.
export function movementKind(change) {
  const number = Number(change);
  if (!Number.isFinite(number) || number === 0) {
    return 'neutral';
  }
  return number > 0 ? 'success' : 'danger';
}

// 12.5, "kg" -> "+12.5 kg"; -3, "kg" -> "-3 kg"
export function formatSignedQuantity(change, unit = '') {
  const number = Number(change);
  // Number(null) and Number('') are 0, so a missing value must be checked first.
  if (change === null || change === undefined || change === '' || !Number.isFinite(number)) {
    return '—';
  }
  const sign = number > 0 ? '+' : number < 0 ? '-' : '';
  return `${sign}${formatQuantity(Math.abs(number), unit)}`;
}

// The first 8 characters of an id, used as a short reference such as "Harvest #3f9a1c2e".
export function shortId(id) {
  return id ? String(id).slice(0, 8) : '';
}

// Which record a movement belongs to, when the database says so.
export function movementReference(movement) {
  if (movement.harvest_id) {
    return `Harvest #${shortId(movement.harvest_id)}`;
  }
  if (movement.order_id) {
    return `Order #${shortId(movement.order_id)}`;
  }
  return '';
}

// ----- Inventory rows -----
function one(value) {
  return Array.isArray(value) ? value[0] : value;
}

// Turns the raw rows from the database into flat rows the screens can use, sorted by product name.
export function normalizeInventoryRows(rows) {
  return (rows || [])
    .map((row) => {
      const product = one(row.products) || {};
      const category = one(product.categories);
      return {
        productId: row.product_id,
        name: product.name || 'Unnamed product',
        unit: product.unit || '',
        category: category && category.name ? category.name : '',
        quantity: row.quantity_available,
        threshold: row.low_stock_threshold,
        updatedAt: row.updated_at,
        status: classifyStock(row.quantity_available, row.low_stock_threshold),
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

// How many products are out of stock, low, or fine.
export function countByStatus(rows) {
  const counts = { out: 0, low: 0, ok: 0, unknown: 0 };
  for (const row of rows) {
    counts[row.status] += 1;
  }
  return counts;
}

// Total stock for each unit. Different units (kg, piece, ...) are NEVER added together.
// Amounts are added in hundredths so 0.1 + 0.2 does not give 0.30000000000000004.
export function summarizeStockByUnit(rows) {
  const totals = new Map();
  for (const row of rows) {
    const unit = row.unit || 'unit';
    const hundredths = Math.round((Number(row.quantity) || 0) * 100);
    const entry = totals.get(unit) || { unit, hundredths: 0, products: 0 };
    entry.hundredths += hundredths;
    entry.products += 1;
    totals.set(unit, entry);
  }
  return [...totals.values()]
    .map((entry) => ({ unit: entry.unit, total: entry.hundredths / 100, products: entry.products }))
    .sort((a, b) => a.unit.localeCompare(b.unit));
}
