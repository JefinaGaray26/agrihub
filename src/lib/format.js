// Display helpers. They only change how a value LOOKS on screen.
// The database stays the source of truth for prices and stock.
// PostgreSQL "numeric" columns can reach JavaScript as numbers or as text,
// so every helper accepts both.

const pesoFormatter = new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' });
const quantityFormatter = new Intl.NumberFormat('en-PH', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});
const dateFormatter = new Intl.DateTimeFormat('en-PH', { dateStyle: 'medium' });
const dateTimeFormatter = new Intl.DateTimeFormat('en-PH', { dateStyle: 'medium', timeStyle: 'short' });

const EMPTY = '—';

function toNumber(value) {
  if (value === null || value === undefined || value === '') {
    return null;
  }
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

// 1234.5 -> "₱1,234.50"
export function formatPeso(value) {
  const number = toNumber(value);
  return number === null ? EMPTY : pesoFormatter.format(number);
}

// 12.5, "kg" -> "12.5 kg"
export function formatQuantity(value, unit = '') {
  const number = toNumber(value);
  if (number === null) {
    return EMPTY;
  }
  const text = quantityFormatter.format(number);
  return unit ? `${text} ${unit}` : text;
}

// "2026-12-11" -> "Dec 11, 2026". A plain date is read as a LOCAL date so it never shifts by a day.
export function formatDate(value) {
  if (!value) {
    return EMPTY;
  }
  const text = String(value);
  const plain = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  const date = plain ? new Date(Number(plain[1]), Number(plain[2]) - 1, Number(plain[3])) : new Date(text);
  return Number.isNaN(date.getTime()) ? EMPTY : dateFormatter.format(date);
}

export function formatDateTime(value) {
  if (!value) {
    return EMPTY;
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? EMPTY : dateTimeFormatter.format(date);
}
