# AGRIHUB notifications: setup and safe database update

The notification bell in the top bar is now connected to the Supabase database.
Notifications are created by database triggers when real events happen. They arrive
live through Supabase Realtime.

## 1. Apply the SQL migration (one time)

File: `supabase/migrations/20261216_notifications.sql`

This migration is **additive**. It creates one new table (`public.notifications`),
new indexes, new triggers and new functions. It does not delete or change existing
rows, tables, policies or functions. You can run it again safely.

Steps:

1. Open your Supabase project, then **SQL Editor**, then **New query**.
2. Paste the complete contents of `supabase/migrations/20261216_notifications.sql`.
3. Optional: first check that the tables the triggers use exist. Run this read-only query:

   ```sql
   select to_regclass('public.orders') as orders,
          to_regclass('public.inventory') as inventory,
          to_regclass('public.products') as products,
          to_regclass('public.profiles') as profiles;
   ```

   All four values must be non-null. (They already exist in your live database.)
4. Run the migration. It runs inside one transaction (`BEGIN` ... `COMMIT`).
5. Check the result (read-only):

   ```sql
   select tablename, rowsecurity
   from pg_tables
   where schemaname = 'public' and tablename = 'notifications';

   select policyname, cmd
   from pg_policies
   where schemaname = 'public' and tablename = 'notifications';

   select tgname
   from pg_trigger
   where tgrelid in ('public.orders'::regclass, 'public.inventory'::regclass,
                     'public.notifications'::regclass)
     and not tgisinternal
     and tgname like '%notification%';
   ```

   Expected: `rowsecurity = true`, three policies (SELECT, UPDATE, DELETE),
   and triggers for new orders, status changes, payment and low stock.

6. Backfill is **not** required. Notifications start from the moment the
   migration runs. Existing orders do not create old notifications.

## 2. What each role receives

| Event | Recipient | Type | Link |
|---|---|---|---|
| New order placed | Farmer of that order | `new_order` | `/farmer/orders` |
| New order placed | Every active Admin | `new_order` | `/admin/orders` |
| Order status changes | Customer of that order | `order_status` | `/customer/orders` |
| Order cancelled | Also the Farmer (if someone else cancelled) | `order_status` | `/farmer/orders` |
| COD payment marked paid | Customer of that order | `order_payment` | `/customer/orders` |
| Stock becomes low or zero | Farmer who owns the product | `low_stock` | `/farmer/inventory` |

The person who made the change is not notified about their own action.

## 3. Security

- Row Level Security is on. Each signed-in user can read, mark as read and delete
  only rows where `user_id = auth.uid()`.
- The browser has `SELECT`, `DELETE` and `UPDATE (read_at)` only. It cannot change
  the title, body, owner or type of a notification.
- The browser cannot insert notifications. Only the database trigger functions
  (SECURITY DEFINER) create them.
- `anon` has no access at all.
- Realtime respects the same RLS policies.
- No service-role key is used anywhere in the app.

## 4. Live updates (Supabase Realtime)

The migration adds `public.notifications` to the `supabase_realtime` publication
and sets `REPLICA IDENTITY FULL`. No dashboard change is needed. If the footer of
the notification panel says "Live updates on", Realtime is connected. If it says
"Updates refresh automatically", the list still loads on open and when the tab
gets focus, but live push is not connected.

## 5. Rollback (only if you really need it)

This removes notifications and their triggers. It does not touch orders,
inventory, products or profiles.

```sql
begin;
drop trigger if exists notifications_new_order on public.orders;
drop trigger if exists notifications_order_status on public.orders;
drop trigger if exists notifications_order_payment on public.orders;
drop trigger if exists notifications_low_stock on public.inventory;
drop trigger if exists guard_notification_update on public.notifications;
drop function if exists public.notify_new_order();
drop function if exists public.notify_order_status();
drop function if exists public.notify_order_payment();
drop function if exists public.notify_low_stock();
drop function if exists public.notify_user(uuid, text, text, text, text, uuid, uuid, jsonb);
drop function if exists public.guard_notification_update();
drop table if exists public.notifications;
commit;
```

## 6. Test in the live app

1. Log in as a customer, place an order (Cash on Delivery).
2. In the same browser or a second browser, log in as that farmer. The bell shows
   a new-order count and "New order #..." without a page refresh.
3. Log in as an admin. The bell shows the same new order.
4. As the farmer, open Orders, click "Mark Confirmed" (or the next status).
   The customer bell shows "Order #... is confirmed".
5. As the farmer, confirm COD payment. The customer bell shows "Payment received".
6. Click a notification: it is marked read, the count goes down, and the page opens.
7. Use "Mark all as read": the count goes to zero.
8. Cancel a pending order as the customer: the farmer gets a cancellation notice.
9. Click the `×` on a notification: it is deleted.
10. Log in as another user: they never see the first user's notifications.
