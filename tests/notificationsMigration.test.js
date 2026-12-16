// Checks that the notifications migration stays additive and protects user data.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const sql = readFileSync(
  new URL('../supabase/migrations/20261216_notifications.sql', import.meta.url),
  'utf8',
);
const data = readFileSync(new URL('../src/lib/notificationData.js', import.meta.url), 'utf8');
const shell = readFileSync(new URL('../src/components/AppShell.jsx', import.meta.url), 'utf8');
const dashboard = readFileSync(new URL('../src/lib/notificationData.js', import.meta.url), 'utf8');

test('notifications migration only adds objects and never deletes production data', () => {
  assert.match(sql, /CREATE TABLE IF NOT EXISTS public\.notifications/i);
  assert.match(sql, /CREATE INDEX IF NOT EXISTS notifications_user_created_idx/i);
  assert.match(sql, /CREATE INDEX IF NOT EXISTS notifications_user_unread_idx/i);
  assert.doesNotMatch(sql, /\bDROP TABLE\b/i);
  assert.doesNotMatch(sql, /\bTRUNCATE\b/i);
  assert.doesNotMatch(sql, /\bDELETE FROM\b/i);
  assert.doesNotMatch(sql, /DROP POLICY[^;]*ON public\.(?!notifications)/i);
  assert.doesNotMatch(sql, /ALTER TABLE public\.(orders|profiles|products|inventory)\s+(DROP|ALTER)/i);
});

test('notifications table has RLS and own-row-only policies', () => {
  assert.match(sql, /ALTER TABLE public\.notifications ENABLE ROW LEVEL SECURITY/i);
  assert.match(sql, /REVOKE ALL ON public\.notifications FROM PUBLIC, anon, authenticated/i);
  assert.match(sql, /GRANT SELECT, DELETE ON public\.notifications TO authenticated/i);
  assert.match(sql, /GRANT UPDATE \(read_at\) ON public\.notifications TO authenticated/i);
  assert.match(sql, /notifications_select_own[\s\S]*?USING \(user_id = \(SELECT auth\.uid\(\)\)\)/i);
  assert.match(sql, /notifications_update_own[\s\S]*?USING \(user_id = \(SELECT auth\.uid\(\)\)\)/i);
  assert.match(sql, /notifications_delete_own[\s\S]*?USING \(user_id = \(SELECT auth\.uid\(\)\)\)/i);
  assert.doesNotMatch(sql, /GRANT INSERT ON public\.notifications/i);
  assert.doesNotMatch(sql, /FOR INSERT TO authenticated/i);
});

test('database triggers cover new orders, status updates, payment and low stock', () => {
  assert.match(sql, /AFTER INSERT ON public\.orders[\s\S]*?notify_new_order/i);
  assert.match(sql, /AFTER UPDATE OF status ON public\.orders/i);
  assert.match(sql, /AFTER UPDATE OF payment_status ON public\.orders/i);
  assert.match(sql, /ORDER #?|'New order #'/i);
  assert.match(sql, /'order_status'/);
  assert.match(sql, /'order_payment'/);
  assert.match(sql, /AFTER UPDATE OF quantity_available, low_stock_threshold ON public\.inventory/i);
  assert.match(sql, /'low_stock'/);
  assert.match(sql, /p\.role = 'admin' AND p\.is_active/i);
  for (const fn of ['notify_user', 'notify_new_order', 'notify_order_status', 'notify_order_payment', 'notify_low_stock']) {
    assert.match(sql, new RegExp(`REVOKE ALL ON FUNCTION public\\.${fn}\\(`, 'i'));
  }
});

test('realtime publication is added safely', () => {
  assert.match(sql, /ALTER TABLE public\.notifications REPLICA IDENTITY FULL/i);
  assert.match(sql, /pg_publication_tables/i);
  assert.match(sql, /ALTER PUBLICATION supabase_realtime ADD TABLE public\.notifications/i);
});

test('frontend connects the bell to Supabase and Realtime', () => {
  assert.match(data, /from\('notifications'\)/);
  assert.match(data, /\.is\('read_at', null\)/);
  assert.match(data, /postgres_changes/);
  assert.match(data, /table: 'notifications'/);
  assert.match(shell, /useNotifications\(profile\.id\)/);
  assert.match(shell, /<NotificationPanel/);
  assert.match(shell, /notification-badge/);
  assert.match(dashboard, /markAllNotificationsRead/);
});
