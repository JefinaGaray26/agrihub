-- AGRIHUB M3 Batch B2: addresses, farm locations, delivery zones, rates and atomic COD checkout.
-- Additive migration. Requires the existing M1/M2/M3 schema and functions.
-- DO NOT run the original DB-M3 migration again.

BEGIN;

CREATE TABLE IF NOT EXISTS public.customer_addresses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  label text NOT NULL DEFAULT 'Home' CHECK (label IN ('Home','Work','Other')),
  recipient_name text NOT NULL CHECK (btrim(recipient_name) <> ''),
  phone text NOT NULL CHECK (btrim(phone) <> ''),
  province text NOT NULL CHECK (btrim(province) <> ''),
  city_municipality text NOT NULL CHECK (btrim(city_municipality) <> ''),
  barangay text NOT NULL CHECK (btrim(barangay) <> ''),
  street_address text NOT NULL CHECK (btrim(street_address) <> ''),
  latitude double precision CHECK (latitude IS NULL OR latitude BETWEEN -90 AND 90),
  longitude double precision CHECK (longitude IS NULL OR longitude BETWEEN -180 AND 180),
  is_default boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT customer_addresses_coordinates_pair CHECK ((latitude IS NULL) = (longitude IS NULL))
);
CREATE INDEX IF NOT EXISTS customer_addresses_owner_idx ON public.customer_addresses(customer_id, created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS customer_addresses_one_default_idx ON public.customer_addresses(customer_id) WHERE is_default;

CREATE TABLE IF NOT EXISTS public.farmer_locations (
  farmer_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE RESTRICT,
  province text NOT NULL CHECK (btrim(province) <> ''),
  city_municipality text NOT NULL CHECK (btrim(city_municipality) <> ''),
  barangay text NOT NULL CHECK (btrim(barangay) <> ''),
  street_address text NOT NULL CHECK (btrim(street_address) <> ''),
  latitude double precision CHECK (latitude IS NULL OR latitude BETWEEN -90 AND 90),
  longitude double precision CHECK (longitude IS NULL OR longitude BETWEEN -180 AND 180),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT farmer_locations_coordinates_pair CHECK ((latitude IS NULL) = (longitude IS NULL))
);

CREATE TABLE IF NOT EXISTS public.delivery_zones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  province text NOT NULL CHECK (btrim(province) <> ''),
  city_municipality text NOT NULL CHECK (btrim(city_municipality) <> ''),
  barangay text,
  is_active boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT delivery_zones_barangay_not_blank CHECK (barangay IS NULL OR btrim(barangay) <> '')
);
CREATE UNIQUE INDEX IF NOT EXISTS delivery_zones_unique_location_idx
  ON public.delivery_zones (lower(btrim(province)), lower(btrim(city_municipality)), COALESCE(lower(btrim(barangay)), ''));

CREATE TABLE IF NOT EXISTS public.shipping_rates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  farmer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  zone_id uuid NOT NULL REFERENCES public.delivery_zones(id) ON DELETE RESTRICT,
  amount numeric(12,2) NOT NULL CHECK (amount >= 0),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT shipping_rates_farmer_zone_unique UNIQUE (farmer_id, zone_id)
);
CREATE INDEX IF NOT EXISTS shipping_rates_zone_active_idx ON public.shipping_rates(zone_id, is_active);

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS delivery_address_snapshot jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS delivery_zone_id uuid REFERENCES public.delivery_zones(id) ON DELETE RESTRICT,
  ADD COLUMN IF NOT EXISTS shipping_fee numeric(12,2) NOT NULL DEFAULT 0 CHECK (shipping_fee >= 0),
  ADD COLUMN IF NOT EXISTS checkout_request_id uuid;
CREATE UNIQUE INDEX IF NOT EXISTS orders_checkout_request_farmer_idx
  ON public.orders(customer_id, checkout_request_id, farmer_id)
  WHERE checkout_request_id IS NOT NULL;

-- Keep the chosen recipient's name and phone out of farmer-readable orders.
-- Farmers can retrieve these fields only through the status-gated RPC below.
CREATE TABLE IF NOT EXISTS public.order_delivery_contacts (
  order_id uuid PRIMARY KEY REFERENCES public.orders(id) ON DELETE RESTRICT,
  recipient_name text NOT NULL CHECK (btrim(recipient_name) <> ''),
  phone text NOT NULL CHECK (btrim(phone) <> ''),
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.order_delivery_contacts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.order_delivery_contacts FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.get_order_delivery_contacts(p_order_ids uuid[])
RETURNS TABLE(order_id uuid, recipient_name text, phone text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $fn$
DECLARE
  v_uid uuid := auth.uid();
  v_role text;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  v_role := public.my_role();

  IF NOT EXISTS (
    SELECT 1 FROM public.profiles pr
    WHERE pr.id = v_uid AND pr.is_active AND pr.role = v_role
  ) THEN
    RAISE EXCEPTION 'Account is inactive or invalid.';
  END IF;

  IF p_order_ids IS NULL OR cardinality(p_order_ids) = 0 THEN
    RETURN;
  END IF;

  IF v_role = 'customer' THEN
    RETURN QUERY
    SELECT c.order_id, c.recipient_name, c.phone
    FROM public.order_delivery_contacts c
    JOIN public.orders o ON o.id = c.order_id
    WHERE o.customer_id = v_uid AND o.id = ANY(p_order_ids);
  ELSIF v_role = 'farmer' THEN
    RETURN QUERY
    SELECT c.order_id, c.recipient_name, c.phone
    FROM public.order_delivery_contacts c
    JOIN public.orders o ON o.id = c.order_id
    WHERE o.farmer_id = v_uid
      AND o.id = ANY(p_order_ids)
      AND o.status IN ('confirmed', 'preparing', 'out_for_delivery');
  END IF;
END;
$fn$;
REVOKE ALL ON FUNCTION public.get_order_delivery_contacts(uuid[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_order_delivery_contacts(uuid[]) TO authenticated;

ALTER TABLE public.customer_addresses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.farmer_locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delivery_zones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shipping_rates ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.customer_addresses, public.farmer_locations, public.delivery_zones, public.shipping_rates FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.customer_addresses TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.farmer_locations TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.delivery_zones TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.shipping_rates TO authenticated;

DROP POLICY IF EXISTS customer_addresses_owner_select ON public.customer_addresses;
DROP POLICY IF EXISTS customer_addresses_owner_insert ON public.customer_addresses;
DROP POLICY IF EXISTS customer_addresses_owner_update ON public.customer_addresses;
DROP POLICY IF EXISTS customer_addresses_owner_delete ON public.customer_addresses;
CREATE POLICY customer_addresses_owner_select ON public.customer_addresses FOR SELECT TO authenticated USING (customer_id = (SELECT auth.uid()) AND public.my_role() = 'customer');
CREATE POLICY customer_addresses_owner_insert ON public.customer_addresses FOR INSERT TO authenticated WITH CHECK (customer_id = (SELECT auth.uid()) AND public.my_role() = 'customer');
CREATE POLICY customer_addresses_owner_update ON public.customer_addresses FOR UPDATE TO authenticated USING (customer_id = (SELECT auth.uid()) AND public.my_role() = 'customer') WITH CHECK (customer_id = (SELECT auth.uid()) AND public.my_role() = 'customer');
CREATE POLICY customer_addresses_owner_delete ON public.customer_addresses FOR DELETE TO authenticated USING (customer_id = (SELECT auth.uid()) AND public.my_role() = 'customer');

DROP POLICY IF EXISTS farmer_locations_owner_select ON public.farmer_locations;
DROP POLICY IF EXISTS farmer_locations_owner_insert ON public.farmer_locations;
DROP POLICY IF EXISTS farmer_locations_owner_update ON public.farmer_locations;
DROP POLICY IF EXISTS farmer_locations_admin_select ON public.farmer_locations;
CREATE POLICY farmer_locations_owner_select ON public.farmer_locations FOR SELECT TO authenticated USING (farmer_id = (SELECT auth.uid()) AND public.my_role() = 'farmer');
CREATE POLICY farmer_locations_owner_insert ON public.farmer_locations FOR INSERT TO authenticated WITH CHECK (farmer_id = (SELECT auth.uid()) AND public.my_role() = 'farmer');
CREATE POLICY farmer_locations_owner_update ON public.farmer_locations FOR UPDATE TO authenticated USING (farmer_id = (SELECT auth.uid()) AND public.my_role() = 'farmer') WITH CHECK (farmer_id = (SELECT auth.uid()) AND public.my_role() = 'farmer');
CREATE POLICY farmer_locations_admin_select ON public.farmer_locations FOR SELECT TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS delivery_zones_admin_all ON public.delivery_zones;
CREATE POLICY delivery_zones_admin_all ON public.delivery_zones FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS shipping_rates_admin_all ON public.shipping_rates;
CREATE POLICY shipping_rates_admin_all ON public.shipping_rates FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE OR REPLACE FUNCTION public.set_b2_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $fn$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$fn$;
REVOKE ALL ON FUNCTION public.set_b2_updated_at() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS customer_addresses_updated_at ON public.customer_addresses;
CREATE TRIGGER customer_addresses_updated_at BEFORE UPDATE ON public.customer_addresses FOR EACH ROW EXECUTE FUNCTION public.set_b2_updated_at();
DROP TRIGGER IF EXISTS farmer_locations_updated_at ON public.farmer_locations;
CREATE TRIGGER farmer_locations_updated_at BEFORE UPDATE ON public.farmer_locations FOR EACH ROW EXECUTE FUNCTION public.set_b2_updated_at();
DROP TRIGGER IF EXISTS delivery_zones_updated_at ON public.delivery_zones;
CREATE TRIGGER delivery_zones_updated_at BEFORE UPDATE ON public.delivery_zones FOR EACH ROW EXECUTE FUNCTION public.set_b2_updated_at();
DROP TRIGGER IF EXISTS shipping_rates_updated_at ON public.shipping_rates;
CREATE TRIGGER shipping_rates_updated_at BEFORE UPDATE ON public.shipping_rates FOR EACH ROW EXECUTE FUNCTION public.set_b2_updated_at();

CREATE OR REPLACE FUNCTION public.checkout_orders(
  p_items jsonb,
  p_address_id uuid,
  p_notes text,
  p_checkout_request_id uuid
)
RETURNS TABLE(
  order_id uuid,
  farmer_id uuid,
  item_count integer,
  subtotal numeric(12,2),
  shipping_fee numeric(12,2),
  total numeric(12,2),
  delivery_zone_id uuid
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $fn$
DECLARE
  v_uid uuid := auth.uid();
  v_role text;
  v_farmer uuid;
  v_order uuid;
  v_count integer;
  v_expected integer;
  v_bad boolean;
  v_items jsonb;
  v_address public.customer_addresses%ROWTYPE;
  v_zone_id uuid;
  v_shipping numeric(12,2);
  v_subtotal numeric(12,2);
  v_address_text text;
  v_snapshot jsonb;
BEGIN

  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  v_role := public.my_role();

  IF v_role IS DISTINCT FROM 'customer' THEN
    RAISE EXCEPTION
      'Only active customers may place orders.';
  END IF;


  IF p_address_id IS NULL OR p_checkout_request_id IS NULL THEN
    RAISE EXCEPTION 'A saved delivery address and checkout request ID are required.';
  END IF;

  -- Serialize attempts sharing the same customer/request key, even if a
  -- client retries with a different address selection at the same time.
  PERFORM pg_advisory_xact_lock(
    hashtextextended(v_uid::text || ':' || p_checkout_request_id::text, 0)
  );

  -- Idempotent response after a client-side timeout: return the orders already
  -- committed for this customer/request instead of placing them twice.
  IF EXISTS (
    SELECT 1 FROM public.orders o
    WHERE o.customer_id = v_uid
      AND o.checkout_request_id = p_checkout_request_id
  ) THEN
    RETURN QUERY
    SELECT o.id, o.farmer_id,
           (SELECT count(*)::integer FROM public.order_items oi WHERE oi.order_id = o.id),
           COALESCE((SELECT sum(oi.quantity * oi.unit_price) FROM public.order_items oi WHERE oi.order_id = o.id), 0)::numeric(12,2),
           o.shipping_fee,
           (COALESCE((SELECT sum(oi.quantity * oi.unit_price) FROM public.order_items oi WHERE oi.order_id = o.id), 0) + o.shipping_fee)::numeric(12,2),
           o.delivery_zone_id
    FROM public.orders o
    WHERE o.customer_id = v_uid
      AND o.checkout_request_id = p_checkout_request_id
    ORDER BY o.farmer_id;
    RETURN;
  END IF;

  SELECT * INTO v_address
  FROM public.customer_addresses ca
  WHERE ca.id = p_address_id
    AND ca.customer_id = v_uid
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'The selected delivery address was not found.';
  END IF;

  -- Recheck after locking the customer's address so concurrent requests using
  -- the same idempotency key return the first committed checkout.
  IF EXISTS (
    SELECT 1 FROM public.orders o
    WHERE o.customer_id = v_uid
      AND o.checkout_request_id = p_checkout_request_id
  ) THEN
    RETURN QUERY
    SELECT o.id, o.farmer_id,
           (SELECT count(*)::integer FROM public.order_items oi WHERE oi.order_id = o.id),
           COALESCE((SELECT sum(oi.quantity * oi.unit_price) FROM public.order_items oi WHERE oi.order_id = o.id), 0)::numeric(12,2),
           o.shipping_fee,
           (COALESCE((SELECT sum(oi.quantity * oi.unit_price) FROM public.order_items oi WHERE oi.order_id = o.id), 0) + o.shipping_fee)::numeric(12,2),
           o.delivery_zone_id
    FROM public.orders o
    WHERE o.customer_id = v_uid
      AND o.checkout_request_id = p_checkout_request_id
    ORDER BY o.farmer_id;
    RETURN;
  END IF;

  SELECT dz.id INTO v_zone_id
  FROM public.delivery_zones dz
  WHERE dz.is_active
    AND lower(btrim(dz.province)) = lower(btrim(v_address.province))
    AND lower(btrim(dz.city_municipality)) = lower(btrim(v_address.city_municipality))
    AND (dz.barangay IS NULL OR lower(btrim(dz.barangay)) = lower(btrim(v_address.barangay)))
  ORDER BY (dz.barangay IS NOT NULL) DESC
  LIMIT 1
  FOR SHARE;

  IF v_zone_id IS NULL THEN
    RAISE EXCEPTION 'Delivery is not yet available for this address.';
  END IF;

  v_address_text := concat_ws(', ', v_address.street_address, v_address.barangay,
    v_address.city_municipality, v_address.province);
  -- Do not copy recipient name or phone into orders: farmers can read their
  -- own order rows before confirmation. Buyer contact details remain behind
  -- the existing get_order_parties() status gate.
  v_snapshot := jsonb_build_object(
    'province', v_address.province,
    'city_municipality', v_address.city_municipality,
    'barangay', v_address.barangay,
    'street_address', v_address.street_address,
    'latitude', v_address.latitude,
    'longitude', v_address.longitude
  );


  IF p_items IS NULL THEN
    RAISE EXCEPTION
      'Cart must contain at least one item.';
  END IF;

  IF jsonb_typeof(p_items) <> 'array' THEN
    RAISE EXCEPTION
      'Cart items must be a JSON array.';
  END IF;

  IF jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION
      'Cart must contain at least one item.';
  END IF;


  -- Each entry must contain exactly product_id and quantity.

  IF EXISTS (
    SELECT 1
    FROM jsonb_array_elements(p_items) AS item(value)
    WHERE CASE
      WHEN jsonb_typeof(item.value) = 'object'
      THEN
        (
          SELECT count(*)
          FROM jsonb_object_keys(item.value)
        ) <> 2
        OR NOT (item.value ? 'product_id')
        OR NOT (item.value ? 'quantity')
        OR jsonb_typeof(item.value->'product_id') <> 'string'
        OR jsonb_typeof(item.value->'quantity') <> 'number'
      ELSE TRUE
    END
  ) THEN
    RAISE EXCEPTION
      'Each cart item must be an object containing exactly product_id and quantity.';
  END IF;


  -- Validate UUID text before casting it to uuid.

  IF EXISTS (
    SELECT 1
    FROM jsonb_array_elements(p_items) AS item(value)
    WHERE NOT (
      (item.value->>'product_id') ~*
      '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    )
  ) THEN
    RAISE EXCEPTION
      'Each product_id must be a valid UUID.';
  END IF;


  -- Validate each original quantity.

  IF EXISTS (
    SELECT 1
    FROM jsonb_to_recordset(p_items)
      AS x(product_id uuid, quantity numeric)
    WHERE x.product_id IS NULL
       OR x.quantity IS NULL
       OR x.quantity <= 0
       OR x.quantity <> round(x.quantity, 2)
       OR x.quantity >= 10000000000
  ) THEN
    RAISE EXCEPTION
      'Each cart item needs a valid product_id and a positive quantity with at most two decimal places.';
  END IF;


  -- Merge duplicate product IDs.
  -- Reject a merged total that cannot fit numeric(12,2).

  IF EXISTS (
    SELECT 1
    FROM jsonb_to_recordset(p_items)
      AS x(product_id uuid, quantity numeric)
    GROUP BY product_id
    HAVING SUM(quantity) >= 10000000000
  ) THEN
    RAISE EXCEPTION
      'The combined quantity for a product exceeds the supported limit.';
  END IF;


  -- Build the normalized cart with exactly one entry per product.

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'product_id', merged.product_id,
        'quantity', merged.total_quantity
      )
      ORDER BY merged.product_id
    ),
    '[]'::jsonb
  )
  INTO v_items
  FROM (
    SELECT
      x.product_id,
      SUM(x.quantity) AS total_quantity
    FROM jsonb_to_recordset(p_items)
      AS x(product_id uuid, quantity numeric)
    GROUP BY x.product_id
  ) AS merged;


  SELECT count(*)
  INTO v_expected
  FROM jsonb_to_recordset(v_items)
    AS x(product_id uuid, quantity numeric);


  -- Lock products and inventory rows in deterministic product-ID order.

  PERFORM p.id
  FROM public.products p
  JOIN public.inventory i
    ON i.product_id = p.id
  JOIN jsonb_to_recordset(v_items)
    AS x(product_id uuid, quantity numeric)
    ON x.product_id = p.id
  ORDER BY p.id
  FOR UPDATE OF p, i;


  SELECT count(*)
  INTO v_count
  FROM public.products p
  JOIN public.inventory i
    ON i.product_id = p.id
  JOIN jsonb_to_recordset(v_items)
    AS x(product_id uuid, quantity numeric)
    ON x.product_id = p.id;

  IF v_count <> v_expected THEN
    RAISE EXCEPTION
      'One or more cart products do not exist or have no inventory row.';
  END IF;


  -- Lock customer and seller profiles in deterministic order.

  PERFORM pr.id
  FROM public.profiles pr
  WHERE pr.id = v_uid
     OR pr.id IN (
       SELECT p.farmer_id
       FROM public.products p
       JOIN jsonb_to_recordset(v_items)
         AS x(product_id uuid, quantity numeric)
         ON x.product_id = p.id
     )
  ORDER BY pr.id
  FOR UPDATE;


  IF NOT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = v_uid
      AND is_active
      AND role = 'customer'
  ) THEN
    RAISE EXCEPTION
      'Customer account is inactive or invalid.';
  END IF;


  -- Validate listing, seller status, stock, and price.

  SELECT EXISTS (
    SELECT 1
    FROM public.products p
    JOIN public.inventory i
      ON i.product_id = p.id
    JOIN public.profiles seller
      ON seller.id = p.farmer_id
    JOIN jsonb_to_recordset(v_items)
      AS x(product_id uuid, quantity numeric)
      ON x.product_id = p.id
    WHERE p.is_listed IS NOT TRUE
       OR seller.is_active IS NOT TRUE
       OR seller.role <> 'farmer'
       OR i.quantity_available < x.quantity
       OR p.price_per_unit <= 0
  )
  INTO v_bad;

  IF v_bad THEN
    RAISE EXCEPTION
      'A cart product is unlisted, unavailable, has insufficient stock, or its seller is inactive.';
  END IF;


  -- Lock and validate one active rate for every farmer in the cart.
  PERFORM sr.id
  FROM public.shipping_rates sr
  JOIN public.products p ON p.farmer_id = sr.farmer_id
  JOIN jsonb_to_recordset(v_items) AS x(product_id uuid, quantity numeric) ON x.product_id = p.id
  WHERE sr.zone_id = v_zone_id AND sr.is_active
  ORDER BY sr.farmer_id
  FOR UPDATE OF sr;

  IF EXISTS (
    SELECT 1
    FROM (
      SELECT DISTINCT p.farmer_id
      FROM public.products p
      JOIN jsonb_to_recordset(v_items) AS x(product_id uuid, quantity numeric) ON x.product_id = p.id
    ) sellers
    WHERE NOT EXISTS (
      SELECT 1 FROM public.shipping_rates sr
      WHERE sr.farmer_id = sellers.farmer_id
        AND sr.zone_id = v_zone_id AND sr.is_active
    )
  ) THEN
    RAISE EXCEPTION 'Shipping is not configured for one or more farms in this delivery zone.';
  END IF;

  -- Create one order per seller. Any exception rolls back every order and
  -- stock movement in this function call (PostgreSQL transaction semantics).
  FOR v_farmer IN
    SELECT DISTINCT p.farmer_id
    FROM public.products p
    JOIN jsonb_to_recordset(v_items)
      AS x(product_id uuid, quantity numeric)
      ON x.product_id = p.id
    ORDER BY p.farmer_id
  LOOP

    SELECT sr.amount INTO v_shipping
    FROM public.shipping_rates sr
    WHERE sr.farmer_id = v_farmer
      AND sr.zone_id = v_zone_id
      AND sr.is_active;

    SELECT COALESCE(sum(p.price_per_unit * x.quantity), 0)::numeric(12,2)
    INTO v_subtotal
    FROM public.products p
    JOIN jsonb_to_recordset(v_items) AS x(product_id uuid, quantity numeric) ON x.product_id = p.id
    WHERE p.farmer_id = v_farmer;

    INSERT INTO public.orders(
      customer_id, farmer_id, delivery_address, notes,
      delivery_address_snapshot, delivery_zone_id, shipping_fee, checkout_request_id
    )
    VALUES (
      v_uid, v_farmer, v_address_text, NULLIF(btrim(p_notes), ''),
      v_snapshot, v_zone_id, v_shipping, p_checkout_request_id
    )
    RETURNING id INTO v_order;

    INSERT INTO public.order_delivery_contacts(order_id, recipient_name, phone)
    VALUES (v_order, v_address.recipient_name, v_address.phone);

    INSERT INTO public.order_items(
      order_id,
      product_id,
      quantity,
      unit_price
    )
    SELECT
      v_order,
      p.id,
      x.quantity,
      p.price_per_unit
    FROM public.products p
    JOIN jsonb_to_recordset(v_items)
      AS x(product_id uuid, quantity numeric)
      ON x.product_id = p.id
    WHERE p.farmer_id = v_farmer
    ORDER BY p.id;

    GET DIAGNOSTICS v_count = ROW_COUNT;


    -- Existing M2 AFTER INSERT ledger trigger applies
    -- these negative inventory deltas.

    INSERT INTO public.stock_movements(
      product_id,
      movement_type,
      quantity_change,
      order_id,
      created_by,
      note
    )
    SELECT
      oi.product_id,
      'order_out',
      -oi.quantity,
      v_order,
      v_uid,
      'Stock deducted for customer order.'
    FROM public.order_items oi
    WHERE oi.order_id = v_order
    ORDER BY oi.product_id;


    order_id := v_order;
    farmer_id := v_farmer;
    item_count := v_count;
    subtotal := v_subtotal;
    shipping_fee := v_shipping;
    total := v_subtotal + v_shipping;
    delivery_zone_id := v_zone_id;

    RETURN NEXT;

  END LOOP;

END;
$fn$;



-- Prevent bypassing the new mandatory shipping checks through the old RPC.
REVOKE ALL ON FUNCTION public.place_order(jsonb, text, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.checkout_orders(jsonb, uuid, text, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.checkout_orders(jsonb, uuid, text, uuid) TO authenticated;

COMMIT;
