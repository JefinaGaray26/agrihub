# Milestone 2, Batch B Test Plan: Harvest Management

Fill in **Actual Result** and **Status** yourself after really trying each test.
Use only `PASS`, `FAIL` or `NOT TESTED`. Never mark PASS unless you saw it work.

Use a TEST farmer account and test products named `TEST-...`. Never write real passwords here.
Harvests can never be deleted. They can only be voided, so keep your test data small and clearly named.

## Section 1: Automated checks (our own code, no live database)

| Test | Expected Result | Actual Result | Status |
|---|---|---|---|
| `npm test` | All tests pass (46 in Claude's copy) | 46 pass, 0 fail (run by Claude). Re-run on your PC: ______ | PASS in Claude's copy, PC: ______ |
| `npm run lint -- src` | 0 warnings, 0 errors | 0 warnings, 0 errors (Claude's copy). Re-run on your PC: ______ | PASS in Claude's copy, PC: ______ |
| `npm run build` | Build succeeds | Succeeded (Claude's copy). Re-run on your PC: ______ | PASS in Claude's copy, PC: ______ |

These tests cover the form rules (required location and grade, A/B/C only, positive quantity, 2 decimals, no future date,
reasons of 5+ characters), the payload builders (only allowed columns are sent), and the exact RPC argument names.
They do **not** prove that Supabase accepts the requests. Section 2 does that.

## Section 2: Manual browser tests (real Supabase). Log in as a test farmer who has at least one product

Before you start, note the product's stock in **Products** (it should be 0 for a new product).

| # | Test | Expected Result | Actual Result | Status |
|---|---|---|---|---|
| B1 | Look at the menu | "Harvests" link appears | | NOT TESTED |
| B2 | Open Harvests with a farmer who has no products | "Add a product first" message | | NOT TESTED |
| B3 | Open Harvests with products but no harvests | "No harvests recorded yet" with a Record harvest button | | NOT TESTED |
| B4 | Record a harvest: TEST product, today, quantity 20, location "TEST field", Grade A, a note | Success message; the harvest is in the list as Active | | NOT TESTED |
| B5 | Open Products | The product's stock increased by exactly 20 | | NOT TESTED |
| B6 | Look at the product dropdown on the form | Only your own products are listed | | NOT TESTED |
| B7 | Leave all fields empty and submit | Errors on product, quantity, location and grade; nothing saved | | NOT TESTED |
| B8 | Quantity `0`, `-5`, `abc`, `12.345` | An error each time | | NOT TESTED |
| B9 | Pick tomorrow's date (type it in if the picker blocks it) | Error "cannot be in the future" | | NOT TESTED |
| B10 | Click Record harvest twice quickly | The button locks while saving; only one harvest is created | | NOT TESTED |
| B11 | Filter the history by product and by status | The list narrows correctly | | NOT TESTED |
| B12 | Edit details of an active harvest (change location and grade) | Success message; the list shows the new values; stock is unchanged | | NOT TESTED |
| B13 | Open the Edit page | Product and quantity are shown but cannot be changed | | NOT TESTED |
| B14 | Correct quantity 20 to 15 with the reason "Counted again" | Success; the list shows 15; stock decreased by 5 | | NOT TESTED |
| B15 | Correct to the same quantity (15) | The dialog shows an error; nothing changes | | NOT TESTED |
| B16 | Correct with a reason of 3 characters | Error asking for at least 5 characters | | NOT TESTED |
| B17 | Correct 15 to 18 | Success; stock increased by 3 | | NOT TESTED |
| B18 | Click Void and read the dialog | It explains the consequences and asks for a reason | | NOT TESTED |
| B19 | Void with Cancel | Nothing changes | | NOT TESTED |
| B20 | Void with a reason of 3 characters | Error asking for at least 5 characters | | NOT TESTED |
| B21 | Void with a valid reason ("Entered by mistake") | Success; status Voided with the reason and time; stock decreased by the harvest quantity; no action buttons | | NOT TESTED |
| B22 | Open the Edit address of a voided harvest | "This harvest is voided" message | | NOT TESTED |
| B23 | Stock already sold (cannot be tested yet): correcting down or voiding a harvest whose stock was sold must be refused by the database with its own message. This needs orders, which are built in Milestone 4 and 5, so leave it NOT TESTED for now | The database refuses and the app shows its message | Not possible until orders exist | NOT TESTED |
| B24 | Try to delete the TEST product that now has a harvest (Products page) | The database refuses; message says to unlist instead | | NOT TESTED |

## Section 3: Security tests (real Supabase)

| # | Test | Expected Result | Actual Result | Status |
|---|---|---|---|---|
| B25 | Farmer 1 copies a harvest edit address. Farmer 2 opens it | "Harvest not found" | | NOT TESTED |
| B26 | Farmer 2's harvest list | Shows none of Farmer 1's harvests | | NOT TESTED |
| B27 | Log in as a customer and open `/farmer/harvests` | "Access denied" | | NOT TESTED |
| B28 | Logged out, open `/farmer/harvests` | Redirected to the login page | | NOT TESTED |

## Section 4: Read-only integrity check (run in the Supabase SQL Editor after testing)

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

To see the movements of your tests (READ-ONLY):

```sql
select m.created_at, p.name, m.movement_type, m.quantity_change, m.note
from public.stock_movements m
join public.products p on p.id = m.product_id
order by m.created_at desc
limit 20;
```

You should see `harvest_in` (plus), `harvest_adjustment` (plus or minus, with your reason) and `harvest_reversal` (minus).

| # | Test | Expected Result | Actual Result | Status |
|---|---|---|---|---|
| B29 | First SQL above | `matches` is true for every product | | NOT TESTED |
| B30 | Second SQL above | The movement types and signs match what you did | | NOT TESTED |
