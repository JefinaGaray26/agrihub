# Milestone 2 Test Plan: Farmer Module

Fill in **Actual Result** and **Status** yourself after really trying each test.
Use only `PASS`, `FAIL` or `NOT TESTED`. Never mark PASS unless you saw it work.

Use a TEST farmer account and start every test product name with `TEST-` (for example `TEST-Tomato`).
A product that gets harvest, stock or order history can never be deleted, only unlisted, so keep test names clear.
Never write real passwords in this file.

## Batch A: Shared building blocks and Product management

### A. Automated checks

| Test | Expected Result | Actual Result | Status |
|---|---|---|---|
| `npm test` | All tests pass (30 in Claude's copy) | 30 pass, 0 fail (run by Claude on its copy). Re-run on your PC: ______ | PASS in Claude's copy, PC: ______ |
| `npm run lint` | 0 warnings, 0 errors | 0 warnings, 0 errors (Claude's copy). Re-run on your PC: ______ | PASS in Claude's copy, PC: ______ |
| `npm run build` | Build succeeds | Succeeded (Claude's copy). Re-run on your PC: ______ | PASS in Claude's copy, PC: ______ |

### B. Manual browser tests (log in as a test farmer)

| # | Test | Expected Result | Actual Result | Status |
|---|---|---|---|---|
| A1 | Look at the menu | "Dashboard" and "Products" links appear for a farmer | | NOT TESTED |
| A2 | Open Products with no products yet | "You have no products yet" message with an Add product button | | NOT TESTED |
| A3 | Add a product with valid data (`TEST-Tomato`, Vegetables, kg, 45.50) | Success message; product appears in the list, Unlisted, stock 0 | | NOT TESTED |
| A4 | Open the category dropdown | The 6 starter categories are listed | | NOT TESTED |
| A5 | Submit the form with an empty name | Error message on the name field; nothing saved | | NOT TESTED |
| A6 | Enter price `0`, `-5`, `abc`, `12.345` | An error on the price field each time | | NOT TESTED |
| A7 | Add another product with the same name | Message: you already have a product with this name | | NOT TESTED |
| A8 | Edit a product (change price to 50) and save | Success message; the list shows ₱50.00 | | NOT TESTED |
| A9 | Click List, then Unlist | The badge changes each time, with a success message | | NOT TESTED |
| A10 | List a product with stock 0 | The note "Hidden from customers until it has stock" appears | | NOT TESTED |
| A11 | Search by part of a name; filter by category and by status | The list narrows correctly; clearing shows everything | | NOT TESTED |
| A12 | Delete a brand-new product (no history) and confirm | It disappears with a success message | | NOT TESTED |
| A13 | Click Delete, then Cancel | Nothing is deleted | | NOT TESTED |
| A14 | Prices display with the peso sign and 2 decimals | Example: ₱45.50 | | NOT TESTED |
| A15 | Narrow the browser window (phone size) | The table scrolls sideways inside its box; the page does not break | | NOT TESTED |

### C. Security tests

| # | Test | Expected Result | Actual Result | Status |
|---|---|---|---|---|
| A16 | Log in as Farmer 1, copy an edit-page address of one of their products. Log out, log in as Farmer 2 and open that address | "Product not found" (the database hides it) | | NOT TESTED |
| A17 | Log in as a customer and open `/farmer/products` | "Access denied" page | | NOT TESTED |
| A18 | Log out and open `/farmer/products` | You are sent to the login page | | NOT TESTED |
| A19 | After creating a product, open Supabase Table Editor, `inventory` table (viewing only) | A row for the product exists with `quantity_available` 0 (created by the trigger) | | NOT TESTED |
