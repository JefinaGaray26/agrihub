# Milestone 2, Batch C Test Plan: Inventory, Stock History, Manual Adjustment and Dashboard

Fill in **Actual Result** and **Status** yourself after really trying each test.
Use only `PASS`, `FAIL` or `NOT TESTED`. Never mark PASS unless you saw it work.

Use a TEST farmer account. Prepare at least two test products named `TEST-...`:
- one that already has stock (record a harvest of about 20),
- one with stock 0 (new product, no harvest).
Never write real passwords here. Stock changes cannot be deleted, only corrected with a new adjustment.

## Section 1: Automated checks (our own code, no live database)

| Test | Expected Result | Actual Result | Status |
|---|---|---|---|
| `npm test` | All tests pass (72 in Claude's copy) | 72 pass, 0 fail (run by Claude). Re-run on your PC: ______ | PASS in Claude's copy, PC: ______ |
| `npm run lint` | 0 warnings, 0 errors | 0 warnings, 0 errors (Claude's copy). Re-run on your PC: ______ | PASS in Claude's copy, PC: ______ |
| `npm run build` | Build succeeds | Succeeded (Claude's copy). Re-run on your PC: ______ | PASS in Claude's copy, PC: ______ |

These tests cover the stock status rule, movement labels, signed quantities, totals per unit, threshold and adjustment
validation, the payloads (only `low_stock_threshold` is ever sent for inventory), and the exact RPC argument names.
They do **not** prove that Supabase accepts the requests. Sections 2 to 5 do that.

## Section 2: Inventory (log in as the test farmer, open Inventory)

| # | Test | Expected Result | Actual Result | Status |
|---|---|---|---|---|
| C1 | Open Inventory | A table lists only your products with category, available quantity with unit, threshold, status, last updated | | NOT TESTED |
| C2 | A product with stock 0 | Red "Out of stock" badge | | NOT TESTED |
| C3 | A product with stock above its threshold | Green "In stock" badge | | NOT TESTED |
| C4 | Edit the threshold of a stocked product to a number above its stock (for example stock 20, threshold 50) and Save | Success message; the badge becomes yellow "Low stock"; the available quantity is unchanged | | NOT TESTED |
| C5 | Set the threshold equal to the stock (20 and 20) | "Low stock" (at or below the threshold counts as low) | | NOT TESTED |
| C6 | Threshold `-1`, `abc`, `1.234`, or empty | An error appears under the field; nothing is saved | | NOT TESTED |
| C7 | Click Edit, then Cancel | No change | | NOT TESTED |
| C8 | Search by part of a name; filter by category and by status | The list narrows correctly; clearing shows everything | | NOT TESTED |
| C9 | Use a filter that matches nothing | "No products match your filters" | | NOT TESTED |
| C10 | A new farmer with no products opens Inventory | "No inventory yet" with an Add product button | | NOT TESTED |
| C11 | Narrow the window (phone size) | The table scrolls inside its box; the page does not break | | NOT TESTED |

## Section 3: Manual stock adjustment

| # | Test | Expected Result | Actual Result | Status |
|---|---|---|---|---|
| C12 | Click Adjust stock on a row | A window opens with that product already chosen | | NOT TESTED |
| C13 | Use the top "Adjust stock" button | The product dropdown lists only your products | | NOT TESTED |
| C14 | Add 5 with the reason "Recount found extra" and press Review | A review screen shows the product, +5, stock now, expected stock after and the reason | | NOT TESTED |
| C15 | On the review screen press Back | You return to the form with your values kept | | NOT TESTED |
| C16 | Confirm the addition | Success message; Available is exactly 5 higher; the dialog closes | | NOT TESTED |
| C17 | Subtract 3 with the reason "Spoiled in storage" and confirm | Success; Available is exactly 3 lower | | NOT TESTED |
| C18 | Reason `abcd`, `    ` or `ab cd` | An error: at least 5 characters that are not spaces | | NOT TESTED |
| C19 | Quantity `0`, `-2`, `abc`, `1.234` or empty | An error each time | | NOT TESTED |
| C20 | No product chosen | An error asks you to choose a product | | NOT TESTED |
| C21 | Subtract more than the stock (for example 1000) and confirm on the review screen | The review warns it will be refused; after confirming, the DATABASE refuses with its own message ("Stock cannot go below zero..."), the dialog stays open, and the stock is unchanged | | NOT TESTED |
| C22 | Press Confirm twice quickly | The button locks while working; only one adjustment is recorded | | NOT TESTED |
| C23 | After a success, open Stock history | The adjustment is listed as "Manual adjustment" with the right sign and your reason | | NOT TESTED |

## Section 4: Stock history

| # | Test | Expected Result | Actual Result | Status |
|---|---|---|---|---|
| C24 | Open Stock history | Newest movements first, with date and time, product, type, signed change with unit, reference and note | | NOT TESTED |
| C25 | Look at your harvest, correction, void and adjustment movements | Labels "Harvest recorded", "Harvest corrected", "Harvest voided", "Manual adjustment"; plus signs are green and minus signs red | | NOT TESTED |
| C26 | Harvest-related rows | The reference shows "Harvest #" followed by 8 characters | | NOT TESTED |
| C27 | Filter by product | Only that product's movements | | NOT TESTED |
| C28 | Filter by movement type | Only that type | | NOT TESTED |
| C29 | Use both filters, then clear them | Combined filtering works and clearing shows everything again | | NOT TESTED |
| C30 | A filter with no matches | "No movements match your filters" | | NOT TESTED |
| C31 | With more than 25 movements (create extra tiny adjustments if needed) | Newer and Older buttons work; the page count is correct; changing a filter returns to page 1 | | NOT TESTED |
| C32 | A farmer with no movements | "No stock movements yet" | | NOT TESTED |

## Section 5: Dashboard

| # | Test | Expected Result | Actual Result | Status |
|---|---|---|---|---|
| C33 | A new farmer with no products opens the Dashboard | A welcome message with an Add product button; no fake numbers | | NOT TESTED |
| C34 | A farmer with products | Cards show the real product count, low-stock count and out-of-stock count (compare with the Inventory page) | | NOT TESTED |
| C35 | Stock on hand | Totals are listed separately for each unit (for example kg and piece are never added together) | | NOT TESTED |
| C36 | "Needs attention" | Lists low-stock and out-of-stock products with badges, or says all products have enough stock | | NOT TESTED |
| C37 | Recent harvests and recent stock movements | Show your newest 5 items and match the Harvests and Stock history pages | | NOT TESTED |
| C38 | Click each card and link (Products, Inventory, Harvests, Stock history, Record harvest, Add product) | Each goes to the right page; the menu highlight is correct | | NOT TESTED |
| C39 | Do an adjustment, then return to the Dashboard | The numbers have changed accordingly | | NOT TESTED |

## Section 6: Security

| # | Test | Expected Result | Actual Result | Status |
|---|---|---|---|---|
| C40 | Compare the Inventory and Stock history of two different test farmers | Each farmer sees only their own products and movements | | NOT TESTED |
| C41 | Log in as a customer and open `/farmer/inventory` and `/farmer/stock-history` | "Access denied" | | NOT TESTED |
| C42 | Logged out, open `/farmer/inventory` | Redirected to the login page | | NOT TESTED |

## Section 7: Read-only integrity check (run in the Supabase SQL Editor after testing)

READ-ONLY INSPECTION. For every product, the stock must equal the sum of its stock movements.
The `matches` column must be `true` on every row.

```sql
select p.name,
       i.quantity_available,
       coalesce(sum(m.quantity_change), 0) as ledger_total,
       i.quantity_available = coalesce(sum(m.quantity_change), 0) as matches
from public.products p
join public.inventory i on i.product_id = p.id
left join public.stock_movements m on m.product_id = p.id
group by p.id, p.name, i.quantity_available
order by p.name;
```

| # | Test | Expected Result | Actual Result | Status |
|---|---|---|---|---|
| C43 | Run the SQL above | `matches` is true for every product | | NOT TESTED |
