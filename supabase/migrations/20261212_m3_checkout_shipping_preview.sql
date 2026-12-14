
BEGIN;

CREATE OR REPLACE FUNCTION public.preview_checkout_shipping(
  p_items jsonb,
  p_address_id uuid
)
RETURNS TABLE (
  farmer_id uuid,
  farm_name text,
  item_count integer,
  subtotal numeric,
  shipping_fee numeric,
  total numeric,
  delivery_zone_id uuid
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_address public.customer_addresses%ROWTYPE;
  v_zone_id uuid;
  v_expected integer;
  v_count integer;
  v_bad boolean;
  v_items jsonb;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  IF public.my_role() IS DISTINCT FROM 'customer' THEN
    RAISE EXCEPTION 'Only customers may preview checkout.';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.profiles pr
    WHERE pr.id = v_uid
      AND pr.is_active IS TRUE
      AND pr.role = 'customer'
  ) THEN
    RAISE EXCEPTION 'Customer account is inactive or invalid.';
  END IF;

  IF p_address_id IS NULL THEN
    RAISE EXCEPTION 'A saved delivery address is required.';
  END IF;

  SELECT *
  INTO v_address
  FROM public.customer_addresses ca
  WHERE ca.id = p_address_id
    AND ca.customer_id = v_uid;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'The selected delivery address was not found.';
  END IF;

  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' THEN
    RAISE EXCEPTION 'Cart items must be a JSON array.';
  END IF;

  IF jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Cart must contain at least one item.';
  END IF;

  -- Validate each item has exactly product_id and quantity.
  IF EXISTS (
    SELECT 1
    FROM jsonb_array_elements(p_items) AS item(value)
    WHERE CASE
      WHEN jsonb_typeof(item.value) = 'object' THEN
        (
          SELECT count(*)
          FROM jsonb_object_keys(item.value)
        ) <> 2
        OR NOT (item.value ? 'product_id')
        OR NOT (item.value ? 'quantity')
        OR jsonb_typeof(item.value->'product_id') IS DISTINCT FROM 'string'
        OR jsonb_typeof(item.value->'quantity') IS DISTINCT FROM 'number'
      ELSE TRUE
    END
  ) THEN
    RAISE EXCEPTION
      'Each cart item must contain exactly product_id and quantity.';
  END IF;

  -- Validate UUID strings before casting.
  IF EXISTS (
    SELECT 1
    FROM jsonb_array_elements(p_items) AS item(value)
    WHERE NOT (
      (item.value->>'product_id') ~*
      '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    )
  ) THEN
    RAISE EXCEPTION 'Each product_id must be a valid UUID.';
  END IF;

  -- Validate quantities.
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
      'Each cart item needs a valid product and positive quantity with at most two decimal places.';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM jsonb_to_recordset(p_items)
      AS x(product_id uuid, quantity numeric)
    GROUP BY product_id
    HAVING sum(quantity) >= 10000000000
  ) THEN
    RAISE EXCEPTION 'Combined product quantity exceeds the supported limit.';
  END IF;

  -- Merge duplicate product IDs.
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
      sum(x.quantity) AS total_quantity
    FROM jsonb_to_recordset(p_items)
      AS x(product_id uuid, quantity numeric)
    GROUP BY x.product_id
  ) AS merged;

  SELECT count(*)
  INTO v_expected
  FROM jsonb_to_recordset(v_items)
    AS x(product_id uuid, quantity numeric);

  -- Ensure every product has an inventory row.
  SELECT count(*)
  INTO v_count
  FROM public.products p
  JOIN public.inventory i ON i.product_id = p.id
  JOIN jsonb_to_recordset(v_items)
    AS x(product_id uuid, quantity numeric)
    ON x.product_id = p.id;

  IF v_count <> v_expected THEN
    RAISE EXCEPTION
      'One or more cart products do not exist or have no inventory row.';
  END IF;

  -- Validate product listing, farmer status, stock, and price.
  SELECT EXISTS (
    SELECT 1
    FROM public.products p
    JOIN public.inventory i ON i.product_id = p.id
    JOIN public.profiles seller ON seller.id = p.farmer_id
    JOIN jsonb_to_recordset(v_items)
      AS x(product_id uuid, quantity numeric)
      ON x.product_id = p.id
    WHERE p.is_listed IS NOT TRUE
       OR seller.is_active IS NOT TRUE
       OR seller.role IS DISTINCT FROM 'farmer'
       OR i.quantity_available < x.quantity
       OR p.price_per_unit IS NULL
       OR p.price_per_unit <= 0
  )
  INTO v_bad;

  IF v_bad THEN
    RAISE EXCEPTION
      'A cart product is unlisted, unavailable, has insufficient stock, or its seller is inactive.';
  END IF;

  -- Match the same active delivery zone as checkout_orders.
  SELECT dz.id
  INTO v_zone_id
  FROM public.delivery_zones dz
  WHERE dz.is_active IS TRUE
    AND lower(btrim(dz.province)) = lower(btrim(v_address.province))
    AND lower(btrim(dz.city_municipality)) = lower(btrim(v_address.city_municipality))
    AND (
      dz.barangay IS NULL
      OR lower(btrim(dz.barangay)) = lower(btrim(v_address.barangay))
    )
  ORDER BY (dz.barangay IS NOT NULL) DESC
  LIMIT 1;

  IF v_zone_id IS NULL THEN
    RAISE EXCEPTION
      'Delivery is not yet available for this address.';
  END IF;

  -- Every farm must have an active shipping rate.
  IF EXISTS (
    SELECT 1
    FROM (
      SELECT DISTINCT p.farmer_id
      FROM public.products p
      JOIN jsonb_to_recordset(v_items)
        AS x(product_id uuid, quantity numeric)
        ON x.product_id = p.id
    ) sellers
    WHERE NOT EXISTS (
      SELECT 1
      FROM public.shipping_rates sr
      WHERE sr.farmer_id = sellers.farmer_id
        AND sr.zone_id = v_zone_id
        AND sr.is_active IS TRUE
    )
  ) THEN
    RAISE EXCEPTION
      'Shipping is not configured for one or more farms in this delivery zone.';
  END IF;

  -- Return one preview row per farm. No database records are modified.
  RETURN QUERY
  SELECT
    p.farmer_id,
    COALESCE(
      NULLIF(btrim(seller.farm_name), ''),
      NULLIF(btrim(seller.full_name), ''),
      'Farm'
    ) AS farm_name,
    count(*)::integer AS item_count,
    sum(p.price_per_unit * x.quantity)::numeric(12,2) AS subtotal,
    sr.amount::numeric(12,2) AS shipping_fee,
    (
      sum(p.price_per_unit * x.quantity) + sr.amount
    )::numeric(12,2) AS total,
    v_zone_id AS delivery_zone_id
  FROM public.products p
  JOIN jsonb_to_recordset(v_items)
    AS x(product_id uuid, quantity numeric)
    ON x.product_id = p.id
  JOIN public.profiles seller
    ON seller.id = p.farmer_id
  JOIN public.shipping_rates sr
    ON sr.farmer_id = p.farmer_id
   AND sr.zone_id = v_zone_id
   AND sr.is_active IS TRUE
  GROUP BY
    p.farmer_id,
    seller.farm_name,
    seller.full_name,
    sr.amount
  ORDER BY farm_name;

END;
$function$;

REVOKE ALL ON FUNCTION public.preview_checkout_shipping(jsonb, uuid)
FROM PUBLIC;

REVOKE ALL ON FUNCTION public.preview_checkout_shipping(jsonb, uuid)
FROM anon;

GRANT EXECUTE ON FUNCTION public.preview_checkout_shipping(jsonb, uuid)
TO authenticated;

COMMIT;
