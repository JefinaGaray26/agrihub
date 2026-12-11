# Milestone 3, Batch A Test Plan: Customer Marketplace

Fill in **Actual Result** and **Status** yourself after really trying each test.
Use only `PASS`, `FAIL` or `NOT TESTED`. Never mark PASS unless you saw it work.

Accounts: a TEST customer, a TEST farmer, and the administrator. Never write real passwords here.
Data: at least one product that is **listed** and has **stock above 0** (for example the "Demo Test Farm" product).
For the pagination tests you need more than 12 such products (see P-tests). Cart and checkout are NOT part of this batch.

## Section 1: Automated checks (our own code, no live database)

| Test | Expected Result | Actual Result | Status |
|---|---|---|---|
| `npm test` | All tests pass (103 in Claude's copy) | 103 passed, 0 failed on the student's PC | PASS |
| `npm run lint` | 0 warnings, 0 errors | 0 warnings, 0 errors on the student's PC | PASS |
| `npm run build` | Build succeeds | Build successful on the student's PC. Only the advisory chunk-size warning appeared | PASS |
| Fake-client test (`tests/marketplaceApi.test.js`, part of `npm test`) | The call sends exactly `p_category_id`, `p_search`, `p_limit` (13) and `p_offset` |  | NOT TESTED |

These tests do **not** prove the real database function works with your data. Sections 2 to 8 do that.

## Section 2: Access and navigation

| # | Test | Expected Result | Actual Result | Status |
|---|---|---|---|---|
| M1 | Log in as a customer, look at the menu | "Dashboard" and "Marketplace" links | | NOT TESTED |
| M2 | Customer Dashboard | A "Browse marketplace" button that opens the marketplace | | NOT TESTED |
| M3 | Logged out, open `/customer/marketplace` | Redirected to the login page | Redirected to the Login page | PASS |
| M4 | Log in as a farmer, open `/customer/marketplace` | "Access denied" page | The farmer received the Error 403 (Access denied) page | PASS |
| M5 | Log in as the administrator, open `/customer/marketplace` | "Access denied" page | The administrator received the Error 403 (Access denied) page | PASS |
| M6 | Farmer and admin menus | No Marketplace link | | NOT TESTED |

## Section 3: Listing and product cards

| # | Test | Expected Result | Actual Result | Status |
|---|---|---|---|---|
| M7 | Open the marketplace as a customer | A loading message, then product cards | | NOT TESTED |
| M8 | Look at one card | Category, name, farm name, short description, price with ₱ and unit, quantity available with unit, a View details button, and a placeholder letter instead of a picture | | NOT TESTED |
| M9 | Check the card text | Only the FARM NAME is shown. No farm location, phone, email or address anywhere | | NOT TESTED |
| M10 | Browser DevTools, Network tab, find the `get_marketplace_products` request, read the response | Each row has only the 10 expected fields (no location, phone, email, address or farmer id) | | NOT TESTED |
| M11 | As the farmer, unlist a product that was visible; refresh the customer page | It disappears | | NOT TESTED |
| M12 | As the farmer, make a listed product's stock 0 (manual adjustment); refresh the customer page | It disappears | | NOT TESTED |
| M13 | Make it listed with stock again | It reappears | | NOT TESTED |
| M14 | There are no available products at all | "No products are available yet" | | NOT TESTED |

## Section 4: Search

| # | Test | Expected Result | Actual Result | Status |
|---|---|---|---|---|
| M15 | Search for part of a product name (any capitals) and press Search or Enter | Only matching products; the address bar shows `?q=...` | Searching `Jefina` returned the matching product and updated the URL | PASS |
| M16 | Search for a word that appears only in a description | The product is found | | NOT TESTED |
| M17 | Search for a farm name | Nothing is found (search does not use the farm name) | | NOT TESTED |
| M18 | Search for something that does not exist | "No products match your search" with a Clear button | Searching for a nonexistent product displayed the no-matching-products message and a Clear button | PASS |
| M19 | Search with only spaces, or empty | All products again | | NOT TESTED |
| M20 | Try to type or paste more than 100 characters | The box stops at 100 characters; no error | | NOT TESTED |
| M21 | Type `%` or `_` or a quote `'` | No crash; the page shows results or the empty message | | NOT TESTED |

## Section 5: Category filter

| # | Test | Expected Result | Actual Result | Status |
|---|---|---|---|---|
| M22 | Open the category dropdown | All categories appear, with "All categories" first | All six categories appeared in the dropdown | PASS |
| M23 | Pick a category | Only that category's products; the address bar shows `?category=...` | Selecting Herbs and Spices filtered the listing and updated the category in the URL | PASS |
| M24 | A category with no available products | "No products match your search" | | NOT TESTED |
| M25 | Combine a category with a search word | Both filters apply | | NOT TESTED |
| M26 | Click Clear | Search and category are cleared | Clear filters restored the product listing | PASS |

## Section 6: Address (URL) behaviour

| # | Test | Expected Result | Actual Result | Status |
|---|---|---|---|---|
| M27 | Search and pick a category, then refresh the page | The same search, category and results come back | Refreshing the browser kept the Marketplace and the product listing. Combined search plus category persistence was not tested | PASS |
| M28 | Change filters several times, then use the browser Back button | The earlier filters and results come back, and the search box shows the earlier text | Browser Back removed the Jefina search query and restored the previous Marketplace state. Combined filter history was not tested | PASS |
| M29 | Open `/customer/marketplace?page=abc` | Page 1 (no crash) | | NOT TESTED |
| M30 | Open `/customer/marketplace?category=not-a-valid-id` | Shows all categories (the bad value is ignored) | | NOT TESTED |
| M31 | Open `/customer/marketplace?page=99` | "No products on this page" with a "Go to the first page" button that works | | NOT TESTED |

## Section 7: Pagination (needs more than 12 available products)

To test this, the test farmer must have 13 or more listed products with stock. This is tedious. If you do not do it, mark M32 to M36 NOT TESTED.

| # | Test | Expected Result | Actual Result | Status |
|---|---|---|---|---|
| M32 | Open the marketplace with 13+ products | 12 cards; Next is enabled; Previous is disabled | | NOT TESTED |
| M33 | Click Next | Page 2 loads (the address shows `page=2`), with the remaining products; Previous is enabled; Next is disabled if this is the last page | | NOT TESTED |
| M34 | Click Previous | Back to page 1 with the same first 12 products in the same order | | NOT TESTED |
| M35 | On page 2, change the search or category | The list goes back to page 1 | | NOT TESTED |
| M36 | With exactly 12 products | Next is disabled | | NOT TESTED |

## Section 8: Product details, states and layout

| # | Test | Expected Result | Actual Result | Status |
|---|---|---|---|---|
| M37 | Click View details | A window opens with the picture or letter, category, name, price per unit, quantity available, farm name and the full description | The details dialog displayed the category, name, price, unit, available quantity, farm name and the missing-description message | PASS |
| M38 | Close with the Close button, and again with the Escape key | The window closes both times; the list is unchanged | | NOT TESTED |
| M39 | Look at the details window | No farm location, phone, email or address | No farm location, phone, email or address was displayed in the details dialog | PASS |
| M40 | A product without a description | "The farmer has not added a description." | The missing-description message appeared correctly | PASS |
| M41 | Slow network (DevTools, Network, Slow 3G) | A loading message appears while products load | | NOT TESTED |
| M42 | Go offline (DevTools, Network, Offline) and search | A friendly error and a "Try again" button; after going online, Try again works | | NOT TESTED |
| M43 | Phone-size window | 1 card per row; the toolbar stacks; nothing overflows sideways | | NOT TESTED |
| M44 | Tablet and desktop widths | 2 columns, then 3 columns | | NOT TESTED |
| M45 | Use only the keyboard (Tab, Enter, Escape) | You can search, choose a category, open and close details and use the page buttons | | NOT TESTED |
| M46 | Log in as the farmer and run through the farmer pages | Products, Harvests, Inventory and Stock history still work as before | | NOT TESTED |