-- READ-ONLY preflight for AGRIHUB M3 Batch B2.
-- Safe to run in Supabase SQL Editor; contains SELECT statements only.
-- Run before and after the B2 migration. Never use this as a substitute for the migration.

-- 1. Required M3 base objects and RPCs.
SELECT to_regclass('public.orders') AS orders_table,
       to_regclass('public.order_items') AS order_items_table,
       to_regclass('public.stock_movements') AS stock_movements_table,
       to_regprocedure('public.place_order(jsonb,text,text)') AS old_place_order,
       to_regprocedure('public.cancel_order(uuid,text)') AS cancel_order,
       to_regprocedure('public.advance_order_status(uuid,text)') AS advance_order_status,
       to_regprocedure('public.confirm_cod_payment(uuid)') AS confirm_cod_payment,
       to_regprocedure('public.get_order_parties(uuid[])') AS get_order_parties;

-- 2. B2 tables (NULL means the B2 migration has not created that table).
SELECT to_regclass('public.customer_addresses') AS customer_addresses,
       to_regclass('public.order_delivery_contacts') AS order_delivery_contacts,
       to_regclass('public.farmer_locations') AS farmer_locations,
       to_regclass('public.delivery_zones') AS delivery_zones,
       to_regclass('public.shipping_rates') AS shipping_rates;

-- 3. B2 order columns.
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'orders'
  AND column_name IN ('delivery_address_snapshot', 'delivery_zone_id', 'shipping_fee', 'checkout_request_id')
ORDER BY column_name;

-- 4. B2 RPC and old checkout RPC privileges.
SELECT p.oid::regprocedure AS function_signature,
       p.prosecdef AS security_definer,
       p.proconfig AS function_settings,
       has_function_privilege('authenticated', p.oid, 'EXECUTE') AS authenticated_can_execute
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public'
  AND p.proname IN ('checkout_orders', 'place_order', 'get_order_delivery_contacts')
ORDER BY p.proname;

-- 5. RLS enabled and policies present.
SELECT c.relname AS table_name,
       c.relrowsecurity AS rls_enabled,
       p.policyname,
       p.roles,
       p.cmd
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
LEFT JOIN pg_policies p ON p.schemaname = n.nspname AND p.tablename = c.relname
WHERE n.nspname = 'public'
  AND c.relname IN ('customer_addresses', 'order_delivery_contacts', 'farmer_locations', 'delivery_zones', 'shipping_rates')
ORDER BY c.relname, p.policyname;
