// Pure display helpers for the notification center. No browser or database code here,
// so the automated tests can import this file directly.

export const NOTIFICATION_LIMIT = 30;

export const NOTIFICATION_META = {
  new_order: { icon: '🧾', label: 'New order' },
  order_status: { icon: '🚚', label: 'Order update' },
  order_payment: { icon: '💵', label: 'Payment' },
  low_stock: { icon: '⚠️', label: 'Stock alert' },
  system: { icon: '🔔', label: 'Notice' },
};

export function notificationMeta(type) {
  return NOTIFICATION_META[type] || NOTIFICATION_META.system;
}

// Text inside the small count badge on the bell. Empty when nothing is unread.
export function unreadBadgeText(count) {
  const value = Math.floor(Number(count) || 0);
  if (value <= 0) return '';
  if (value > 99) return '99+';
  return String(value);
}

// "Just now", "5m ago", "3h ago", "Yesterday", "4d ago", then "Dec 12".
export function formatNotificationTime(value, now = Date.now()) {
  if (!value) return '';

  const date = new Date(value);
  const time = date.getTime();
  if (Number.isNaN(time)) return '';

  const diff = Math.max(0, now - time);
  const minute = 60 * 1000;
  const hour = 60 * minute;
  const day = 24 * hour;

  if (diff < minute) return 'Just now';
  if (diff < hour) return `${Math.floor(diff / minute)}m ago`;
  if (diff < day) return `${Math.floor(diff / hour)}h ago`;
  if (diff < 2 * day) return 'Yesterday';
  if (diff < 7 * day) return `${Math.floor(diff / day)}d ago`;

  return new Intl.DateTimeFormat('en-PH', { month: 'short', day: 'numeric' }).format(date);
}

// Adds a notification to the top of the list, replaces any row with the same id,
// keeps newest first and caps the list length.
export function mergeNotification(list, incoming, limit = NOTIFICATION_LIMIT) {
  if (!incoming || !incoming.id) return list || [];

  const next = [incoming, ...(list || []).filter((item) => item.id !== incoming.id)];
  next.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  return next.slice(0, limit);
}
