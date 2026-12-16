-- =====================================================================
-- AGRIHUB database-backed notifications
-- Migration: 20261216_notifications.sql
--
-- WHAT THIS DOES (additive only):
--   1. Creates the public.notifications table + indexes.
--   2. Turns on Row Level Security: a user can read, mark as read and
--      delete ONLY their own notifications. Clients cannot insert rows.
--   3. Adds SECURITY DEFINER trigger functions that create notifications
--      from real system events:
--        - new order placed            -> farmer + all admins
--        - order status changed        -> customer (and farmer on cancel)
--        - COD payment marked as paid  -> customer
--        - stock becomes low / zero    -> farmer who owns the product
--   4. Adds the table to the supabase_realtime publication so the bell
--      updates live (RLS still decides which rows each user receives).
--
-- SAFETY:
--   * No existing table, row, policy, function or trigger is deleted.
--   * No data is changed or removed. Rerunning this file is safe.
--   * Run it in the Supabase SQL Editor (as the project owner).
-- =====================================================================

BEGIN;

-- ---------------------------------------------------------------------
-- 1. TABLE: notifications
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.notifications (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  type        text NOT NULL
              CONSTRAINT notifications_type_valid CHECK (
                type IN ('new_order', 'order_status', 'order_payment', 'low_stock', 'system')
              ),
  title       text NOT NULL CHECK (btrim(title) <> ''),
  body        text NOT NULL DEFAULT '',
  link        text,
  order_id    uuid REFERENCES public.orders(id) ON DELETE SET NULL,
  product_id  uuid REFERENCES public.products(id) ON DELETE SET NULL,
  metadata    jsonb NOT NULL DEFAULT '{}'::jsonb,
  read_at     timestamptz,
  created_at  timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.notifications IS
  'In-app notifications. One row belongs to one user (user_id). Created only by database triggers/functions.';

-- Indexes used by the bell list, unread count and cleanup queries.
CREATE INDEX IF NOT EXISTS notifications_user_created_idx
  ON public.notifications (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS notifications_user_unread_idx
  ON public.notifications (user_id, created_at DESC)
  WHERE read_at IS NULL;

CREATE INDEX IF NOT EXISTS notifications_order_idx
  ON public.notifications (order_id)
  WHERE order_id IS NOT NULL;

-- ---------------------------------------------------------------------
-- 2. ROW LEVEL SECURITY + PRIVILEGES
-- ---------------------------------------------------------------------
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Start from no access for browser roles, then grant only what is needed.
REVOKE ALL ON public.notifications FROM PUBLIC, anon, authenticated;

-- Read own rows, delete own rows, and update ONLY the read_at column.
-- There is deliberately NO INSERT grant/policy for browser roles:
-- notifications are created by the SECURITY DEFINER functions below.
GRANT SELECT, DELETE ON public.notifications TO authenticated;
GRANT UPDATE (read_at) ON public.notifications TO authenticated;

DROP POLICY IF EXISTS notifications_select_own ON public.notifications;
CREATE POLICY notifications_select_own
  ON public.notifications FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS notifications_update_own ON public.notifications;
CREATE POLICY notifications_update_own
  ON public.notifications FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS notifications_delete_own ON public.notifications;
CREATE POLICY notifications_delete_own
  ON public.notifications FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()));

-- Extra guard: even if a future grant is widened, an UPDATE can never
-- change who a notification belongs to or rewrite its content.
CREATE OR REPLACE FUNCTION public.guard_notification_update()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.user_id    := OLD.user_id;
  NEW.type       := OLD.type;
  NEW.title      := OLD.title;
  NEW.body       := OLD.body;
  NEW.link       := OLD.link;
  NEW.order_id   := OLD.order_id;
  NEW.product_id := OLD.product_id;
  NEW.metadata   := OLD.metadata;
  NEW.created_at := OLD.created_at;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.guard_notification_update() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS guard_notification_update ON public.notifications;
CREATE TRIGGER guard_notification_update
  BEFORE UPDATE ON public.notifications
  FOR EACH ROW EXECUTE FUNCTION public.guard_notification_update();

-- ---------------------------------------------------------------------
-- 3. HELPER: insert one notification for one active user
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.notify_user(
  p_user_id    uuid,
  p_type       text,
  p_title      text,
  p_body       text,
  p_link       text DEFAULT NULL,
  p_order_id   uuid DEFAULT NULL,
  p_product_id uuid DEFAULT NULL,
  p_metadata   jsonb DEFAULT '{}'::jsonb
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.notifications
         (user_id, type, title, body, link, order_id, product_id, metadata)
  SELECT pr.id, p_type, p_title, COALESCE(p_body, ''), p_link,
         p_order_id, p_product_id, COALESCE(p_metadata, '{}'::jsonb)
  FROM public.profiles pr
  WHERE pr.id = p_user_id
    AND pr.is_active;
END;
$$;

REVOKE ALL ON FUNCTION public.notify_user(uuid, text, text, text, text, uuid, uuid, jsonb)
  FROM PUBLIC, anon, authenticated;

-- ---------------------------------------------------------------------
-- 4. EVENT TRIGGER: a new order is placed
--    Recipients: the farmer who owns the order + every active admin.
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.notify_new_order()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_code  text := upper(left(NEW.id::text, 8));
  v_admin record;
BEGIN
  BEGIN
    PERFORM public.notify_user(
      NEW.farmer_id,
      'new_order',
      'New order #' || v_code,
      'A customer placed a new order with your farm. Open your orders to review it.',
      '/farmer/orders',
      NEW.id,
      NULL,
      jsonb_build_object('status', NEW.status)
    );

    FOR v_admin IN
      SELECT p.id FROM public.profiles p
      WHERE p.role = 'admin' AND p.is_active
    LOOP
      PERFORM public.notify_user(
        v_admin.id,
        'new_order',
        'New order #' || v_code,
        'A new order was placed on AGRIHUB. Open the order list to monitor it.',
        '/admin/orders',
        NEW.id,
        NULL,
        jsonb_build_object('status', NEW.status)
      );
    END LOOP;
  EXCEPTION WHEN OTHERS THEN
    -- A notification problem must never block checkout.
    RAISE WARNING 'AGRIHUB notification (new order) failed: %', SQLERRM;
  END;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.notify_new_order() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS notifications_new_order ON public.orders;
CREATE TRIGGER notifications_new_order
  AFTER INSERT ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.notify_new_order();

-- ---------------------------------------------------------------------
-- 5. EVENT TRIGGER: order status changes
--    Recipients: the customer (unless they made the change).
--    On cancellation the farmer is also told (unless they made the change).
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.notify_order_status()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_actor       uuid := auth.uid();
  v_code        text := upper(left(NEW.id::text, 8));
  v_label       text;
  v_title       text;
  v_body        text;
  v_reason      text := NULLIF(btrim(COALESCE(NEW.cancel_reason, '')), '');
  v_farmer_body text;
BEGIN
  BEGIN
    v_label := CASE NEW.status
      WHEN 'pending'          THEN 'pending'
      WHEN 'confirmed'        THEN 'confirmed'
      WHEN 'preparing'        THEN 'being prepared'
      WHEN 'out_for_delivery' THEN 'out for delivery'
      WHEN 'completed'        THEN 'completed'
      WHEN 'cancelled'        THEN 'cancelled'
      ELSE NEW.status
    END;

    v_title := CASE NEW.status
      WHEN 'cancelled' THEN 'Order #' || v_code || ' was cancelled'
      WHEN 'completed' THEN 'Order #' || v_code || ' was completed'
      ELSE 'Order #' || v_code || ' is ' || v_label
    END;

    v_body := 'Your order is now ' || v_label || '.';
    IF NEW.status = 'cancelled' AND v_reason IS NOT NULL THEN
      v_body := v_body || ' Reason: ' || v_reason;
    END IF;

    IF NEW.customer_id IS DISTINCT FROM v_actor THEN
      PERFORM public.notify_user(
        NEW.customer_id,
        'order_status',
        v_title,
        v_body,
        '/customer/orders',
        NEW.id,
        NULL,
        jsonb_build_object('status', NEW.status)
      );
    END IF;

    IF NEW.status = 'cancelled' AND NEW.farmer_id IS DISTINCT FROM v_actor THEN
      v_farmer_body := 'Order #' || v_code || ' was cancelled.';
      IF v_reason IS NOT NULL THEN
        v_farmer_body := v_farmer_body || ' Reason: ' || v_reason;
      END IF;

      PERFORM public.notify_user(
        NEW.farmer_id,
        'order_status',
        'Order #' || v_code || ' was cancelled',
        v_farmer_body,
        '/farmer/orders',
        NEW.id,
        NULL,
        jsonb_build_object('status', NEW.status)
      );
    END IF;
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'AGRIHUB notification (order status) failed: %', SQLERRM;
  END;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.notify_order_status() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS notifications_order_status ON public.orders;
CREATE TRIGGER notifications_order_status
  AFTER UPDATE OF status ON public.orders
  FOR EACH ROW
  WHEN (OLD.status IS DISTINCT FROM NEW.status)
  EXECUTE FUNCTION public.notify_order_status();

-- ---------------------------------------------------------------------
-- 6. EVENT TRIGGER: COD payment marked as paid
--    Recipient: the customer who owns the order.
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.notify_order_payment()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_actor uuid := auth.uid();
  v_code  text := upper(left(NEW.id::text, 8));
BEGIN
  BEGIN
    IF NEW.customer_id IS DISTINCT FROM v_actor THEN
      PERFORM public.notify_user(
        NEW.customer_id,
        'order_payment',
        'Payment received for order #' || v_code,
        'The Cash on Delivery payment for your order was marked as paid. Thank you!',
        '/customer/orders',
        NEW.id,
        NULL,
        jsonb_build_object('payment_status', NEW.payment_status)
      );
    END IF;
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'AGRIHUB notification (payment) failed: %', SQLERRM;
  END;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.notify_order_payment() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS notifications_order_payment ON public.orders;
CREATE TRIGGER notifications_order_payment
  AFTER UPDATE OF payment_status ON public.orders
  FOR EACH ROW
  WHEN (OLD.payment_status IS DISTINCT FROM NEW.payment_status
        AND NEW.payment_status = 'paid')
  EXECUTE FUNCTION public.notify_order_payment();

-- ---------------------------------------------------------------------
-- 7. EVENT TRIGGER: stock becomes low or runs out
--    Recipient: the farmer who owns the product.
--    Fires only when stock crosses into the low zone, and does not
--    repeat while an unread low-stock alert for the same product exists.
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.notify_low_stock()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_farmer  uuid;
  v_name    text;
  v_unit    text := '';
  v_out     boolean;
BEGIN
  BEGIN
    IF NEW.low_stock_threshold IS NULL OR NEW.low_stock_threshold <= 0 THEN
      RETURN NEW;
    END IF;

    IF NEW.quantity_available > NEW.low_stock_threshold THEN
      RETURN NEW;
    END IF;

    -- Already in the low zone before this change: do not send again.
    IF OLD.low_stock_threshold > 0
       AND OLD.quantity_available <= OLD.low_stock_threshold THEN
      RETURN NEW;
    END IF;

    SELECT p.farmer_id, p.name, COALESCE(p.unit, '')
      INTO v_farmer, v_name, v_unit
    FROM public.products p
    WHERE p.id = NEW.product_id;

    IF v_farmer IS NULL OR v_farmer = auth.uid() THEN
      RETURN NEW;
    END IF;

    IF EXISTS (
      SELECT 1 FROM public.notifications n
      WHERE n.user_id = v_farmer
        AND n.type = 'low_stock'
        AND n.product_id = NEW.product_id
        AND n.read_at IS NULL
    ) THEN
      RETURN NEW;
    END IF;

    v_out := NEW.quantity_available <= 0;

    PERFORM public.notify_user(
      v_farmer,
      'low_stock',
      CASE WHEN v_out THEN 'Out of stock: ' || v_name
           ELSE 'Low stock: ' || v_name END,
      CASE WHEN v_out
           THEN v_name || ' has no stock left. Restock or unlist it from the marketplace.'
           ELSE v_name || ' has only ' || btrim(to_char(NEW.quantity_available, 'FM999999990.##'))
                || CASE WHEN v_unit = '' THEN '' ELSE ' ' || v_unit END
                || ' available (threshold: '
                || btrim(to_char(NEW.low_stock_threshold, 'FM999999990.##')) || ').'
      END,
      '/farmer/inventory',
      NULL,
      NEW.product_id,
      jsonb_build_object(
        'quantity_available', NEW.quantity_available,
        'low_stock_threshold', NEW.low_stock_threshold
      )
    );
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'AGRIHUB notification (low stock) failed: %', SQLERRM;
  END;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.notify_low_stock() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS notifications_low_stock ON public.inventory;
CREATE TRIGGER notifications_low_stock
  AFTER UPDATE OF quantity_available, low_stock_threshold ON public.inventory
  FOR EACH ROW
  WHEN (OLD.quantity_available IS DISTINCT FROM NEW.quantity_available
        OR OLD.low_stock_threshold IS DISTINCT FROM NEW.low_stock_threshold)
  EXECUTE FUNCTION public.notify_low_stock();

-- ---------------------------------------------------------------------
-- 8. REAL-TIME: add the table to Supabase's realtime publication.
--    REPLICA IDENTITY FULL lets realtime check RLS on UPDATE/DELETE
--    events, so users still receive only their own rows.
-- ---------------------------------------------------------------------
ALTER TABLE public.notifications REPLICA IDENTITY FULL;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime')
     AND NOT EXISTS (
       SELECT 1
       FROM pg_publication_tables
       WHERE pubname = 'supabase_realtime'
         AND schemaname = 'public'
         AND tablename = 'notifications'
     ) THEN
    EXECUTE 'ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications';
  END IF;
END;
$$;

COMMIT;
