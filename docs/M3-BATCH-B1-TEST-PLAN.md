# Milestone 3, Batch B1 Test Plan: Customer Shopping Cart

Fill in **Actual Result** and **Status** yourself after really trying each test.
Use only `PASS`, `FAIL` or `NOT TESTED`. Never mark PASS unless you saw it work.

Accounts: two TEST customers, a TEST farmer, and the administrator. Never write real passwords here.
Data: at least 3 listed products with stock above 0 from at least 2 different farms or farm names
(for the multi-farm tests). Use `TEST-` products for the availability tests, because they change the product.

IMPORTANT: this batch has **no checkout**. The cart lives only in the customer's browser. No test here places an order,
and nothing in this batch writes to the database. The only database changes in this plan are the ones YOU make as the farmer
in tests K26 to K30 (unlist, stock adjustment, price edit) on TEST products.

## Section 1: Automated checks (our own code, no live database)

| Test | Expected Result | Actual Result | Status |
|---|---|---|---|
| `npm test` | All tests pass (150 in Claude's copy) | 150 pass, 0 fail (run by Claude). Re-run on your PC: ______ | PASS in Claude's copy, PC: ______ |
| `npm run lint` | 0 warnings, 0 errors | 0 warnings, 0 errors (Claude's copy). Re-run on your PC: ______ | PASS in Claude's copy, PC: ______ |
| `npm run build` | Build succeeds | Succeeded (Claude's copy). Re-run on your PC: ______ | PASS in Claude's copy, PC: ______ |
| Fake-client test (`tests/cartApi.test.js`, part of `npm test`) | The availability check sends exactly `p_category_id`, `p_search` (null), `p_limit` 50 and `p_offset` | Passed in Claude's copy | PASS in Claude's copy, PC: ______ |

These tests cover the cart rules (no duplicate lines, quantity limits, stock limit when adding, 30-line limit, safe saving and loading,
totals in whole cents) and the availability check (paging, unavailable, low stock, price change, unchecked). They do **not** prove the
screens or the real database function work with your data. The next sections do.

## Section 2: Access and navigation

| # | Test | Expected Result | Actual Result | Status |
|---|---|---|---|---|
| K1 | Log in as a customer, look at the menu | Dashboard, Marketplace and Cart links | | NOT TESTED |
| K2 | Log in as the farmer, then as the administrator | No Cart link in either menu | | NOT TESTED |
| K3 | As the farmer, open `/customer/cart` (then as the administrator) | "Error 403 / Access denied" page | | NOT TESTED |
| K4 | Logged out, open `/customer/cart` | Redirected to the login page | | NOT TESTED |
| K5 | Add products and watch the menu | A number badge next to Cart shows how many different products are in the cart; it disappears when the cart is empty | | NOT TESTED |

## Section 3: Adding to the cart

| # | Test | Expected Result | Actual Result | Status |
|---|---|---|---|---|
| K6 | On a marketplace card, click Add to cart | A success message with a "View cart" link; the badge shows 1 | | NOT TESTED |
| K7 | Click Add to cart on the same card again | Still ONE line for that product in the cart, now with quantity 2; the badge still shows 1 | | NOT TESTED |
| K8 | Open View details, enter a quantity (for a kg product try 2.5) and Add to cart | A success message; the cart shows the added quantity | | NOT TESTED |
| K9 | In the details window try quantity `0`, `-1`, `abc`, `1.234`, and empty | An error under the box each time; the cart does not change | | NOT TESTED |
| K10 | Try to add more than the "available" quantity shown | A message such as "Only 7 bundle available."; the cart does not change | | NOT TESTED |
| K11 | Add some of a product, then add more so the total passes the stock | A message that you already have N in your cart and how many are available | | NOT TESTED |
| K12 | Open the details of a product that is already in your cart | "In your cart now: N unit" is shown | | NOT TESTED |
| K13 | Add products from two different farms | Both are in the cart | | NOT TESTED |
| K14 | (Optional, tedious) Add 30 different products, then a 31st | A message that the cart holds up to 30 different products. If you do not do this test, leave it NOT TESTED | | NOT TESTED |

## Section 4: The cart page

| # | Test | Expected Result | Actual Result | Status |
|---|---|---|---|---|
| K15 | Open Cart with products from two farms | Lines grouped under "Farm: <name>", each with name, price per unit, quantity box, Remove, an estimated subtotal per farm and an estimated total | | NOT TESTED |
| K16 | Change a quantity (for example to 3) and press Enter, then change another and click elsewhere | The quantity is saved and the subtotal and total update | | NOT TESTED |
| K17 | Type an invalid quantity (`0`, `abc`, `1.234`) and press Enter | An error appears; the old quantity stays in the cart | | NOT TESTED |
| K18 | Click Remove on a line | The line disappears; totals update; the badge updates | | NOT TESTED |
| K19 | Click Empty cart, then Cancel; then Empty cart and confirm | Cancel keeps the cart; confirm empties it | | NOT TESTED |
| K20 | Open an empty cart | "Your cart is empty" with a Browse marketplace button that works | | NOT TESTED |
| K21 | Refresh the browser on the Cart page | The same cart comes back | | NOT TESTED |
| K22 | (Optional) Open the cart in two tabs and change it in one | The other tab follows | | NOT TESTED |
| K23 | Log out and log in as a different customer | That customer sees their OWN cart (empty or different), not the first customer's | | NOT TESTED |
| K24 | Log out and log in again as the first customer | The first customer's cart is still there | | NOT TESTED |
| K25 | The text under the total | It says prices and stock are estimates, that the cart becomes about N orders for N farms, that payment is Cash on Delivery, and that checkout is added in the next step. There is NO Place order button | | NOT TESTED |

## Section 5: Availability check (real database)

Do these on TEST products with the farmer account, then reopen or refresh the customer's Cart page.

| # | Test | Expected Result | Actual Result | Status |
|---|---|---|---|---|
| K26 | Farmer unlists a product that is in the customer's cart | The cart shows "No longer available" for that line, a red message at the top, and the line is left out of the estimated total | | NOT TESTED |
| K27 | Farmer sets a carted product's stock to 0 (manual adjustment) | The same "No longer available" result | | NOT TESTED |
| K28 | Farmer lowers the stock below the quantity in the cart (but above 0) | "Not enough stock", "Only X available" and a "Set to X" button that changes the quantity | | NOT TESTED |
| K29 | Farmer changes a carted product's price | "Price changed"; the old price is struck through; the estimate uses the new price; "Accept the new prices" makes the notice go away | | NOT TESTED |
| K30 | Farmer lists and restocks the product again, then click Check availability | The line is normal again | | NOT TESTED |
| K31 | Go offline (DevTools, Network, Offline) and open the cart | A message that availability could not be checked and the cart is safe; the lines still show; Try again works after going online | | NOT TESTED |
| K32 | Open the cart on a slow network (DevTools, Slow 3G) | "Checking availability…" appears while the check runs | | NOT TESTED |
| K33 | Add a product, then change its quantity several times | The check does not run again for every quantity change (it runs when products are added or removed or when you press Check availability) | | NOT TESTED |

## Section 6: Privacy and regression

| # | Test | Expected Result | Actual Result | Status |
|---|---|---|---|---|
| K34 | Look at the cart and the details window | Only the FARM NAME is shown: no farm location, phone, email or address | | NOT TESTED |
| K35 | DevTools, Application, Local Storage: open the key that starts with `agrihub.cart.v1.` | Only product ids, quantities and display data (name, unit, price, farm name, stock). No personal data | | NOT TESTED |
| K36 | Marketplace: search, category filter, Clear, pages, refresh and Back | Everything from the Marketplace test plan still works | | NOT TESTED |
| K37 | Log in as the farmer and use Products, Harvests, Inventory and Stock history | They still work as before | | NOT TESTED |

## Section 7: Layout and keyboard

| # | Test | Expected Result | Actual Result | Status |
|---|---|---|---|---|
| K38 | Phone-size window on the Cart page | Lines stack; nothing overflows sideways; the nav badge is readable | | NOT TESTED |
| K39 | Keyboard only (Tab, Enter, Escape) | You can add to cart, edit quantities, remove, and open and close dialogs | | NOT TESTED |
