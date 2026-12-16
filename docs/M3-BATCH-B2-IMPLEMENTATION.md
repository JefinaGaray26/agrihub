# AGRIHUB M3 Batch B2 — Checkout, Delivery and Orders

## Scope implemented

- Customer saved delivery addresses (multiple addresses, recipient/contact, label, structured address, optional coordinates, default flag).
- Farmer structured farm location with optional coordinates.
- OpenStreetMap location preview and browser geolocation helper; manual address/coordinate entry remains available.
- Admin-managed delivery zones and farmer-to-zone fixed shipping rates.
- Atomic multi-farmer Cash on Delivery checkout using database prices and stock, one order per farmer, per-farmer shipping fee and address snapshot.
- Checkout request idempotency key; the same key returns already-created orders after an uncertain network response.
- Customer order history and pending/unpaid cancellation.
- Farmer order status progression, cancellation and COD payment confirmation using the existing M3 RPCs.
- Admin order monitoring.

## Database migration

File: `supabase/migrations/20261212_m3_batch_b2.sql`

Prerequisite: the existing M1, M2 and M3 schema and functions must already be installed. This is an additive B2 migration. **Do not rerun the DB-M3 first-install script and do not run `supabase/schema.sql` as a replacement for the full migration history.**

The migration creates customer/farmer location and delivery configuration tables, adds shipping/address/idempotency snapshots to `orders`, and creates `checkout_orders(jsonb, uuid, text, uuid)`. It revokes authenticated execution of the old `place_order(jsonb,text,text)` RPC so checkout cannot bypass shipping validation. It does not execute itself against a live Supabase project.

## Checkout rules

- COD only. No GCash or payment gateway integration.
- Shipping zone matching uses normalized province + city/municipality and the most-specific matching barangay zone (barangay-specific wins over city-wide).
- Every farmer in the cart must have an active shipping rate for the matched active zone; otherwise the whole checkout fails.
- Database reads current product price and stock; browser price/stock snapshots are never sent as authoritative values.
- Orders, items and stock movements are created in one database transaction. Any exception rolls back the whole RPC call.
- Shipping fee and delivery-address JSON snapshot are stored per farmer order.
- Client retry must reuse the same checkout request UUID; the UI does not automatically retry.

## Maps limitation

The UI uses an OpenStreetMap embedded preview, browser geolocation (permission-based), and manual latitude/longitude entry. The embedded map is navigable, but it is not a draggable/click-to-drop pin widget. No paid map key or new map SDK is required. If a draggable pin is a defense requirement, add a reviewed map SDK in a later dedicated change.

## Verification boundaries

Automated source tests cover cart regressions and B2 migration invariants. These tests do not execute PostgreSQL. The SQL migration still requires review and execution by the project owner in the correct Supabase project, followed by real customer/farmer/admin browser tests. No live SQL was executed by this implementation.


**Privacy safeguard:** The order delivery snapshot stores the delivery address and optional coordinates only. It deliberately excludes recipient name and phone because farmers can read their own order rows while an order is pending. Buyer contact details continue to be supplied through the existing `get_order_parties()` status gate.


### Recipient privacy

The selected address recipient name and phone are stored in `order_delivery_contacts`, a table with RLS enabled and no direct authenticated grants. The `get_order_delivery_contacts(uuid[])` SECURITY DEFINER RPC exposes the saved recipient details to the customer for their own orders and to the owning farmer only after the order reaches confirmed, preparing, or out-for-delivery. Pending orders do not expose recipient contact details.
