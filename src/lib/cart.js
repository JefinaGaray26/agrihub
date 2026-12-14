// Pure rules for the customer shopping cart. Nothing here talks to the browser or the database,
// so every function can be tested on its own.
//
// SAFETY: the cart stores a product id and a quantity. It also keeps a small "snapshot" of the product
// (name, unit, price, farm, last known stock) ONLY to draw the page. Those numbers are never trusted:
// the database function checkout_orders reads the real price and stock again when an order is placed.
import { formatPeso, formatQuantity } from './format.js';
import { isUuid } from './marketplace.js';

export const CART_MAX_LINES = 30;
export const CART_STORAGE_VERSION = 1;

// Same limits as the database (numeric(12,2), quantity above 0, at most 2 decimals).
const QUANTITY_PATTERN = /^\d{1,10}(\.\d{1,2})?$/;
const MAX_QUANTITY = 10000000000;

// One cart per user, so two accounts on the same computer never share a cart.
export function cartStorageKey(userId) {
  return `agrihub.cart.v${CART_STORAGE_VERSION}.${userId}`;
}

export function roundQuantity(value) {
  return Math.round(value * 100) / 100;
}

// Returns a valid quantity as a number, or null. Accepts typed text ("2.5") or a number.
export function parseQuantity(value) {
  if (typeof value === 'number') {
    if (!Number.isFinite(value) || value <= 0 || value >= MAX_QUANTITY) {
      return null;
    }
    const rounded = roundQuantity(value);
    return Math.abs(value - rounded) < 1e-9 ? rounded : null;
  }
  const text = String(value === null || value === undefined ? '' : value).trim();
  if (!QUANTITY_PATTERN.test(text)) {
    return null;
  }
  const number = Number(text);
  return number > 0 && number < MAX_QUANTITY ? number : null;
}

const QUANTITY_ERROR = 'Enter a quantity above zero with at most 2 decimal places.';

// A cart line built from a marketplace product (see normalizeProduct in marketplace.js).
function lineFromProduct(product, quantity) {
  const stock = Number(product.quantity);
  return {
    productId: product.productId,
    quantity,
    name: product.name,
    unit: product.unit,
    price: Number(product.price),
    farmName: product.farmName || '',
    categoryId: product.categoryId || '',
    stock: Number.isFinite(stock) ? stock : null,
  };
}

// Adds a product. A product already in the cart is NEVER added twice: its line just gets more quantity.
// Returns { lines, error }. When "error" is not empty, "lines" is the unchanged cart.
export function addLine(lines, product, quantity) {
  const amount = parseQuantity(quantity);
  if (amount === null) {
    return { lines, error: QUANTITY_ERROR };
  }

  const existing = lines.find((line) => line.productId === product.productId);
  const inCart = existing ? existing.quantity : 0;
  const total = roundQuantity(inCart + amount);
  if (total >= MAX_QUANTITY) {
    return { lines, error: 'That quantity is too large.' };
  }

  // The product data comes fresh from the marketplace, so it is fair to stop an obvious over-order here.
  // The database still makes the final decision when the order is placed.
  const stock = Number(product.quantity);
  if (Number.isFinite(stock) && total > stock) {
    const available = formatQuantity(stock, product.unit);
    return {
      lines,
      error: inCart > 0 ? `You already have ${formatQuantity(inCart, product.unit)} in your cart. Only ${available} available.` : `Only ${available} available.`,
    };
  }

  if (!existing && lines.length >= CART_MAX_LINES) {
    return { lines, error: `Your cart can hold up to ${CART_MAX_LINES} different products.` };
  }

  const fresh = lineFromProduct(product, total);
  const next = existing ? lines.map((line) => (line.productId === fresh.productId ? fresh : line)) : [...lines, fresh];
  return { lines: next, error: '' };
}

// Changes the quantity of one line. Stock is checked later by the availability check and by the database.
export function setLineQuantity(lines, productId, quantity) {
  const amount = parseQuantity(quantity);
  if (amount === null) {
    return { lines, error: QUANTITY_ERROR };
  }
  if (!lines.some((line) => line.productId === productId)) {
    return { lines, error: 'That product is not in your cart.' };
  }
  return {
    lines: lines.map((line) => (line.productId === productId ? { ...line, quantity: amount } : line)),
    error: '',
  };
}

export function removeLine(lines, productId) {
  return lines.filter((line) => line.productId !== productId);
}

// Updates the display snapshot (price, stock, name...) from fresh marketplace data. Quantities are not touched.
// "currentById" is an object: { [productId]: normalizedProduct }.
export function updateSnapshots(lines, currentById) {
  return lines.map((line) => {
    const current = currentById[line.productId];
    if (!current) {
      return line;
    }
    const refreshed = lineFromProduct(current, line.quantity);
    return { ...refreshed, categoryId: refreshed.categoryId || line.categoryId };
  });
}

// ----- Saving and loading (the browser's localStorage holds this text) -----

function cleanText(value, max) {
  return typeof value === 'string' ? value.slice(0, max) : '';
}

// Turns anything read from storage into a safe cart. Bad lines are dropped, duplicates are merged,
// extra fields are removed, and the size is limited. Storage can be edited by anyone, so nothing is trusted.
export function sanitizeLines(raw) {
  if (!Array.isArray(raw)) {
    return [];
  }
  const byId = new Map();
  for (const item of raw) {
    if (!item || typeof item !== 'object' || !isUuid(item.productId)) {
      continue;
    }
    const quantity = parseQuantity(item.quantity);
    const price = Number(item.price);
    if (quantity === null || !Number.isFinite(price) || price < 0) {
      continue;
    }
    const stock = item.stock === null || item.stock === undefined ? null : Number(item.stock);
    const line = {
      productId: item.productId,
      quantity,
      name: cleanText(item.name, 200) || 'Product',
      unit: cleanText(item.unit, 20),
      price,
      farmName: cleanText(item.farmName, 200),
      categoryId: isUuid(item.categoryId) ? item.categoryId : '',
      stock: Number.isFinite(stock) && stock >= 0 ? stock : null,
    };
    const existing = byId.get(line.productId);
    if (existing) {
      existing.quantity = roundQuantity(existing.quantity + line.quantity);
    } else {
      byId.set(line.productId, line);
    }
  }
  return [...byId.values()].slice(0, CART_MAX_LINES);
}

export function parseStoredCart(text) {
  if (!text) {
    return [];
  }
  try {
    const value = JSON.parse(text);
    return sanitizeLines(Array.isArray(value) ? value : value && value.lines);
  } catch {
    return [];
  }
}

export function serializeCart(lines) {
  return JSON.stringify({ version: CART_STORAGE_VERSION, lines });
}

// ----- Totals (calculated in whole cents so 0.1 + 0.2 never gives 0.30000000000000004) -----

export function lineSubtotalCents(quantity, price) {
  return Math.round((Math.round(quantity * 100) * Math.round(price * 100)) / 100);
}

export function formatCents(cents) {
  return formatPeso(cents / 100);
}

export function cartLineCount(lines) {
  return lines.length;
}

// Groups lines by farm name for display. Each farm becomes a separate order when the order is placed.
// "priceFor(line)" gives the price to use, and "counts(line)" says whether a line is part of the total.
export function groupByFarm(lines, { priceFor = (line) => line.price, counts = () => true } = {}) {
  const groups = new Map();
  for (const line of lines) {
    const label = line.farmName || 'Farm name not provided';
    const group = groups.get(label) || { label, lines: [], subtotalCents: 0 };
    group.lines.push(line);
    if (counts(line)) {
      group.subtotalCents += lineSubtotalCents(line.quantity, priceFor(line));
    }
    groups.set(label, group);
  }
  return [...groups.values()].sort((a, b) => a.label.localeCompare(b.label));
}

export function groupsTotalCents(groups) {
  return groups.reduce((sum, group) => sum + group.subtotalCents, 0);
}
