// Pure rules for the customer marketplace: search text, page numbers, web address parameters,
// the parameters sent to the database function, and how a product is shown.
// Nothing here talks to the database, so every function can be tested on its own.
import { formatPeso, formatQuantity } from './format.js';

export const PAGE_SIZE = 12;

// The database function refuses a longer search text.
export const SEARCH_MAX_LENGTH = 100;

// The database function accepts a limit from 1 to 50.
const MAX_DATABASE_LIMIT = 50;

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value) {
  return typeof value === 'string' && UUID_PATTERN.test(value);
}

// Blank search means "no search", which the database expects as null.
export function normalizeSearch(text) {
  if (text === null || text === undefined) {
    return null;
  }
  const cleaned = String(text).trim().slice(0, SEARCH_MAX_LENGTH).trim();
  return cleaned === '' ? null : cleaned;
}

// Page numbers start at 1. Anything that is not a whole number of 1 or more becomes page 1.
export function parsePage(value) {
  const number = Number(value);
  return Number.isInteger(number) && number >= 1 && number <= 100000 ? number : 1;
}

// Reads ?q=...&category=...&page=... from the web address, ignoring bad values.
export function parseMarketplaceParams(searchParams) {
  const category = searchParams.get('category');
  return {
    search: normalizeSearch(searchParams.get('q')) || '',
    categoryId: isUuid(category) ? category : '',
    page: parsePage(searchParams.get('page')),
  };
}

// The opposite: builds the web address parameters. Default values (no search, no category, page 1) are left out.
export function buildMarketplaceQuery({ search = '', categoryId = '', page = 1 } = {}) {
  const query = new URLSearchParams();
  const cleanSearch = normalizeSearch(search);
  if (cleanSearch) {
    query.set('q', cleanSearch);
  }
  if (isUuid(categoryId)) {
    query.set('category', categoryId);
  }
  const cleanPage = parsePage(page);
  if (cleanPage > 1) {
    query.set('page', String(cleanPage));
  }
  return query;
}

// The exact parameter names of get_marketplace_products(p_category_id, p_search, p_limit, p_offset).
// One extra row is requested so we can tell whether a next page exists (the function returns no total).
export function toRpcParams({ search = '', categoryId = '', page = 1 } = {}, pageSize = PAGE_SIZE) {
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize + 1 > MAX_DATABASE_LIMIT) {
    throw new RangeError(`The page size must be between 1 and ${MAX_DATABASE_LIMIT - 1}.`);
  }
  return {
    p_category_id: isUuid(categoryId) ? categoryId : null,
    p_search: normalizeSearch(search),
    p_limit: pageSize + 1,
    p_offset: (parsePage(page) - 1) * pageSize,
  };
}

// Keeps the first "pageSize" rows and says whether the extra row proved there is a next page.
export function splitPage(rows, pageSize = PAGE_SIZE) {
  const list = Array.isArray(rows) ? rows : [];
  return { rows: list.slice(0, pageSize), hasMore: list.length > pageSize };
}

// Only http and https links are used for images. Anything else (javascript:, data:, relative paths) is ignored.
export function safeImageUrl(value) {
  if (!value || typeof value !== 'string') {
    return '';
  }
  try {
    const url = new URL(value.trim());
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : '';
  } catch {
    return '';
  }
}

// Turns a database row into the flat object the screens use.
// Only these fields are ever copied, so nothing else (for example a farm location) can reach the screen by accident.
export function normalizeProduct(row) {
  return {
    productId: row.product_id,
    categoryId: row.category_id,
    categoryName: row.category_name || '',
    name: row.product_name || 'Unnamed product',
    description: row.description || '',
    unit: row.unit || '',
    price: row.price_per_unit,
    imageUrl: safeImageUrl(row.image_url),
    quantity: row.quantity_available,
    farmName: row.farm_name || '',
  };
}

// "₱60.00 per bundle"
export function priceLabel(price, unit) {
  return unit ? `${formatPeso(price)} per ${unit}` : formatPeso(price);
}

// "7 bundle available"
export function stockLabel(quantity, unit) {
  return `${formatQuantity(quantity, unit)} available`;
}

export function farmLabel(farmName) {
  return farmName || 'Farm name not provided';
}

// A short preview of a long description, cut at a word and ended with "…".
export function shortDescription(text, max = 110) {
  const value = String(text || '').trim();
  if (value.length <= max) {
    return value;
  }
  const cut = value.slice(0, max);
  const lastSpace = cut.lastIndexOf(' ');
  return `${(lastSpace > 20 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`;
}

// The big letter shown when a product has no picture.
export function productInitial(name) {
  const first = Array.from(String(name || '').trim())[0];
  return first ? first.toUpperCase() : '?';
}
