# M3 Batch B2 — Manual browser and Supabase test plan

**Do not run checkout tests on real inventory until you have a backup and test products.** Use a dedicated test customer, at least two active test farmers, and test products with known stock. Configure test zones and rates first.

## Database migration prerequisites

1. Confirm the existing M1, M2 and M3 objects are installed.
2. Run the read-only checks in `docs/M3-BATCH-B2-PREFLIGHT.sql` in Supabase SQL Editor.
3. Review `supabase/migrations/20261212_m3_batch_b2.sql` and run it once in the correct project.
4. Re-run the read-only preflight. Confirm all B2 tables, columns, RLS policies and RPC exist.
5. Do not run `supabase/schema.sql` or the DB-M3 first-install package again.

## Customer address and map tests

| ID | Test | Expected |
|---|---|---|
| B2-C01 | Open Addresses with a new customer | Empty state and add-address form |
| B2-C02 | Save a complete manual address without GPS | Address saved successfully |
| B2-C03 | Save a second address | Both addresses appear |
| B2-C04 | Set one address as default | Only that address is marked default |
| B2-C05 | Edit and remove an address | Changes persist; removed address is unavailable |
| B2-C06 | Enter only latitude or only longitude | Client rejects incomplete coordinate pair |
| B2-C07 | Enter out-of-range coordinates | Client rejects invalid coordinates |
| B2-C08 | Deny browser location permission | Manual address entry still works |
| B2-C09 | Use current location with permission | Coordinates populate and OSM preview displays |
| B2-C10 | Open the map link | OpenStreetMap opens the saved marker coordinates |

## Farmer farm-location tests

| ID | Test | Expected |
|---|---|---|
| B2-F01 | Open Farm location as farmer | Structured form loads |
| B2-F02 | Save province, city, barangay and street only | Location saves without GPS |
| B2-F03 | Save coordinates | OSM preview displays the location |
| B2-F04 | Try opening another farmer's location directly | RLS denies access |
| B2-F05 | Open page as customer | Role guard denies access |

## Admin delivery setup tests

| ID | Test | Expected |
|---|---|---|
| B2-A01 | Create an inactive city-wide zone | Zone is listed but checkout cannot use it |
| B2-A02 | Activate the zone | Zone becomes eligible for checkout |
| B2-A03 | Create a barangay-specific zone inside a city-wide zone | Both exist; the barangay-specific active zone wins matching |
| B2-A04 | Add a farmer + zone rate | Rate is saved |
| B2-A05 | Change the same farmer + zone rate | Existing rate is updated, not duplicated |
| B2-A06 | Deactivate a rate | Checkout rejects that farmer + destination combination |
| B2-A07 | Open Delivery setup as farmer/customer | Role guard denies access |

## Checkout and order tests

| ID | Test | Expected |
|---|---|---|
| B2-O01 | Checkout with an empty cart | Checkout cannot proceed |
| B2-O02 | Checkout without a saved address | Address required |
| B2-O03 | Checkout to an unsupported zone | Entire checkout rejected; no order and no stock change |
| B2-O04 | Multi-farmer cart where one farmer lacks an active rate | Entire checkout rejected; no partial order and no stock change |
| B2-O05 | Multi-farmer cart with all rates configured | One order per farmer; each has its own shipping fee |
| B2-O06 | Change browser price before checkout | Database uses current product price |
| B2-O07 | Reduce stock before checkout | Checkout rejected; no order and no stock change |
| B2-O08 | Force a database failure after one seller would have been processed | Whole transaction rolls back |
| B2-O09 | Re-submit the same checkout request UUID | Existing order rows returned; no duplicate order or stock deduction |
| B2-O10 | Use a new checkout request UUID | New checkout is treated as a new attempt |
| B2-O11 | Refresh confirmation page | Customer can find all orders in order history |
| B2-O12 | Customer views order history | Only own orders and own order items are shown |
| B2-O13 | Customer cancels pending unpaid order | Order becomes cancelled and stock is restored once |
| B2-O14 | Customer attempts to cancel confirmed order | Database rejects cancellation |
| B2-O15 | Customer attempts to cancel paid order | Database rejects cancellation |
| B2-O16 | Farmer advances pending → confirmed → preparing → out for delivery → completed | Only valid next transition succeeds |
| B2-O17 | Farmer confirms COD before out-for-delivery | Database rejects confirmation |
| B2-O18 | Farmer confirms COD at out-for-delivery/completed | Payment status becomes paid with timestamp |
| B2-O19 | Farmer views another farmer's orders | RLS returns no unauthorized orders |
| B2-O20 | Admin views all orders | All orders visible; no direct status/payment bypass |
| B2-O21 | Farmer opens a pending order | Saved recipient name and phone remain hidden |
| B2-O22 | Farmer confirms the order | Saved recipient name and phone become available through the gated RPC |
| B2-O23 | Farmer requests another farmer’s recipient contact | RPC returns no rows |

## Evidence to record

Record PASS / FAIL / NOT TESTED and screenshots for each test. Automated Node tests do not replace these live database and browser tests. Never claim live RLS, rollback, or stock restoration tests passed until actually run against the project database.
