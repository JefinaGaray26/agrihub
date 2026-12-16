// Tests for the pure notification helpers in src/lib/notificationUi.js.
// Run with: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  NOTIFICATION_LIMIT,
  formatNotificationTime,
  mergeNotification,
  notificationMeta,
  unreadBadgeText,
} from '../src/lib/notificationUi.js';

test('unreadBadgeText shows nothing at zero and caps large counts', () => {
  assert.equal(unreadBadgeText(0), '');
  assert.equal(unreadBadgeText(null), '');
  assert.equal(unreadBadgeText(-3), '');
  assert.equal(unreadBadgeText(1), '1');
  assert.equal(unreadBadgeText(12), '12');
  assert.equal(unreadBadgeText(99), '99');
  assert.equal(unreadBadgeText(120), '99+');
});

test('formatNotificationTime returns short relative labels', () => {
  const now = new Date('2026-12-16T12:00:00Z').getTime();
  assert.equal(formatNotificationTime('2026-12-16T11:59:30Z', now), 'Just now');
  assert.equal(formatNotificationTime('2026-12-16T11:45:00Z', now), '15m ago');
  assert.equal(formatNotificationTime('2026-12-16T09:00:00Z', now), '3h ago');
  assert.equal(formatNotificationTime('2026-12-15T08:00:00Z', now), 'Yesterday');
  assert.equal(formatNotificationTime('2026-12-12T12:00:00Z', now), '4d ago');
  assert.equal(formatNotificationTime('', now), '');
  assert.equal(formatNotificationTime('not-a-date', now), '');
});

test('mergeNotification puts the newest row first and replaces duplicates', () => {
  const old = { id: 'a', created_at: '2026-12-16T10:00:00Z', title: 'Old' };
  const newer = { id: 'b', created_at: '2026-12-16T11:00:00Z', title: 'New' };
  const updated = { id: 'a', created_at: '2026-12-16T10:00:00Z', title: 'Updated' };

  let list = mergeNotification([], old);
  list = mergeNotification(list, newer);
  assert.deepEqual(list.map((item) => item.id), ['b', 'a']);

  list = mergeNotification(list, updated);
  assert.equal(list.length, 2);
  assert.equal(list.find((item) => item.id === 'a').title, 'Updated');
});

test('mergeNotification keeps only the newest rows up to the limit', () => {
  let list = [];
  for (let index = 0; index < NOTIFICATION_LIMIT + 5; index += 1) {
    list = mergeNotification(list, {
      id: `id-${index}`,
      created_at: new Date(Date.UTC(2026, 11, 16, 0, index)).toISOString(),
    });
  }
  assert.equal(list.length, NOTIFICATION_LIMIT);
  assert.equal(list[0].id, `id-${NOTIFICATION_LIMIT + 4}`);
});

test('notificationMeta falls back to a system notice for unknown types', () => {
  assert.equal(notificationMeta('new_order').label, 'New order');
  assert.equal(notificationMeta('low_stock').label, 'Stock alert');
  assert.equal(notificationMeta('something_new').label, 'Notice');
});
