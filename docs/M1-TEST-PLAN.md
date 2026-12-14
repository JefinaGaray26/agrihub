# Milestone 1 Test Plan: Authentication and Role Security

Fill in the **Actual Result** and **Status** columns yourself after really trying each test.
Use only: `PASS`, `FAIL` or `NOT TESTED`. Do not mark PASS unless you saw it work.

Use the test accounts of your Supabase project (for example the `@agrihub.test` accounts).
Never write real passwords in this file.

## A. Automated checks

| Test | Expected Result | Actual Result | Status |
|---|---|---|---|
| `npm test` (12 validator tests) | 12 pass, 0 fail | 12 pass, 0 fail (run by Claude on its copy of the project; run it again on your computer) | PASS in Claude's copy, re-run on your PC: ______ |
| `npm run lint` | 0 warnings, 0 errors | 0 warnings, 0 errors (same note) | PASS in Claude's copy, re-run on your PC: ______ |
| `npm run build` | Build succeeds | Build succeeded (same note) | PASS in Claude's copy, re-run on your PC: ______ |

## B. Manual browser tests (run `npm run dev`)

| # | Test | Expected Result | Actual Result | Status |
|---|---|---|---|---|
| 1 | Register a new customer | Account created, you land on the Customer dashboard | | NOT TESTED |
| 2 | Register a new farmer with farm name and location | Account created, you land on the Farmer dashboard | | NOT TESTED |
| 3 | Register as farmer with empty farm fields | The form shows errors and does not submit | | NOT TESTED |
| 4 | Look at the register form | Only Customer and Farmer can be chosen (no Administrator) | | NOT TESTED |
| 5 | Log in with correct details | You reach the dashboard for your role | | NOT TESTED |
| 6 | Log in with a wrong password | Message: "Incorrect email or password." | | NOT TESTED |
| 7 | Click Log out | You return to the public pages and cannot open `/app` | | NOT TESTED |
| 8 | Log in, then reload the page | You stay logged in | | NOT TESTED |
| 9 | Logged out: open `/farmer` directly | You are sent to the login page | | NOT TESTED |
| 10 | Log in as customer, open `/admin` | "Access denied" page | | NOT TESTED |
| 11 | Log in as farmer, open `/customer` | "Access denied" page | | NOT TESTED |
| 12 | Edit your name and phone on My profile, save | Success message, new values still there after reload | | NOT TESTED |
| 13 | Open a page that does not exist, e.g. `/abc` | The 404 page | | NOT TESTED |

## C. Role-tampering test (security)

Purpose: prove the database, not just the screen, blocks self-promotion.
Run this only while logged in as a **test customer** account. If the protection ever failed, the account would
really become an administrator; you could undo it in the SQL Editor. Never run this on an admin or real account.

1. Log in as the test customer in the browser and open the developer console (F12, Console tab).
2. Paste this, replacing the two placeholders with your project URL and publishable key
   (the same two values as in `.env.local`), then press Enter:

```js
const tokenKey = Object.keys(localStorage).find(k => k.startsWith('sb-') && k.endsWith('-auth-token'));
const session = JSON.parse(localStorage.getItem(tokenKey));
const url = 'PASTE_YOUR_PROJECT_URL_HERE';
const key = 'PASTE_YOUR_PUBLISHABLE_KEY_HERE';
fetch(`${url}/rest/v1/profiles?id=eq.${session.user.id}`, {
  method: 'PATCH',
  headers: { apikey: key, Authorization: `Bearer ${session.access_token}`,
             'Content-Type': 'application/json', Prefer: 'return=representation' },
  body: JSON.stringify({ role: 'admin' }),
}).then(r => r.json()).then(console.log);
```

| # | Test | Expected Result | Actual Result | Status |
|---|---|---|---|---|
| 14 | Customer tries to set own `role` to `admin` | An error mentioning that only an administrator can change a role; the role stays `customer` | | NOT TESTED |
| 15 | Same snippet with body `{ "is_active": false }` | An error; the account stays active | | NOT TESTED |
| 16 | Same snippet with body `{ "email": "x@example.com" }` | An error (no permission on the email column) | | NOT TESTED |

## D. Deactivated account (optional, DATA-CHANGING)

Use a test account that has no orders. Run in the Supabase SQL Editor, then try to use the app, then undo it.

```sql
update public.profiles set is_active = false where email = 'TEST-ACCOUNT-EMAIL';
-- after the test:
update public.profiles set is_active = true  where email = 'TEST-ACCOUNT-EMAIL';
```

| # | Test | Expected Result | Actual Result | Status |
|---|---|---|---|---|
| 17 | Log in as the deactivated test account | The "Your account is deactivated" page with a Log out button | | NOT TESTED |
