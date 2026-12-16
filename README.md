# AGRIHUB: Smart Agricultural Harvest, Inventory & Marketplace Management System

An individual academic final project (Web Development + Database Management).
AGRIHUB connects farmers and customers: farmers record harvests and manage stock, customers browse and order,
and administrators oversee the system. Payment is **Cash on Delivery only**; AGRIHUB records payment status but
never processes money.

- **Student:** _[write your full name here]_
- **Live URL (Vercel):** _[add your Vercel address here]_
- **Backup URL (Netlify):** _[add your Netlify address here]_
- **Repository:** _[add your GitHub link]_

## Project status (kept honest)

| Area | Status |
|---|---|
| Registration, login, logout, session persistence | Built. Browser testing: see `docs/M1-TEST-PLAN.md` |
| Profile viewing and editing | Built |
| Role-based route guards (Admin / Farmer / Customer) | Built |
| Farmer module: products, harvests, inventory, stock history, manual stock adjustment, dashboard | Built. Browser testing: see the test plans in `docs/` (`M2-TEST-PLAN.md`, `M2-BATCH-B-TEST-PLAN.md`, `M2-BATCH-C-TEST-PLAN.md`) |
| Farmer order handling and COD confirmation | B2 implementation prepared; live database/browser verification pending |
| Customer marketplace browsing (search, category filter, pages, product details) | Built. Browser testing: see `docs/M3-BATCH-A-TEST-PLAN.md` |
| Customer shopping cart (add, change quantity, remove, availability check) | Built. Browser testing: see `docs/M3-BATCH-B1-TEST-PLAN.md` |
| Customer checkout (Cash on Delivery), saved addresses and order tracking | B2 implementation prepared; live database/browser verification pending |
| Administrator delivery zones, farmer shipping rates and order monitoring | B2 implementation prepared; live database/browser verification pending |
| Map/location support | OpenStreetMap preview, optional geolocation and manual coordinates; draggable pin not implemented |
| Admin and Customer dashboards | Live summary figures (read-only database queries). Browser verification against the live database is pending |
| Notification center (bell) | Database-backed notifications with role-based events, unread count, mark as read, mark all as read, delete and Supabase Realtime. Needs the `20261216_notifications.sql` migration. See `docs/NOTIFICATIONS-SETUP.md` |
| Deployment | Deployed by the project owner on Vercel (`vercel.json`) and Netlify (`public/_redirects`). Deployment details were not verified in this package; see "Deployment" below |

Customer, Farmer and Administrator dashboards link to the implemented B2 workflows. The Administrator and Customer dashboards also show live summary figures. Full user and category administration is not built yet.

## Tech stack

- React 19 and Vite 8 (JavaScript, ES modules)
- React Router 7 (page navigation)
- Supabase (PostgreSQL database, Auth, Row Level Security) through `@supabase/supabase-js`
- Oxlint (code checks) and Node's built-in test runner

## Setup on your computer

1. Install Node.js (version 20 or newer) from https://nodejs.org
2. Open a terminal in the project folder and run: `npm install`
3. Copy `.env.example` to a new file named `.env.local`
4. Open `.env.local` and fill in the two values from the Supabase dashboard
   (Project Settings, then API Keys). Use ONLY the publishable key.
5. Start the app: `npm run dev` and open the address shown (usually http://localhost:5173)

### Environment variables

| Name | Where to find it | Notes |
|---|---|---|
| `VITE_SUPABASE_URL` | Supabase, Project Settings, API | Your project URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Supabase, Project Settings, API Keys | The publishable (anon) key only |

**Never** put a service-role or secret key in any `VITE_` variable, and never commit `.env.local`
(`.gitignore` already blocks it). On Vercel, add the same two names under Project Settings, Environment Variables.

### Useful commands

| Command | What it does |
|---|---|
| `npm run dev` | Starts the app for development |
| `npm run build` | Builds the production version |
| `npm run lint` | Checks the code for mistakes |
| `npm test` | Runs the automated tests in `tests/` |

## Project structure

```
src/
  main.jsx            Starts React and wraps the app in the router and the auth provider
  App.jsx             The list of pages (routes) and which roles may open them
  auth/               Login state: AuthProvider, RequireAuth, RequireRole, RoleRedirect, roles.js
  components/         Shared pieces: AppShell (header and menu), FormField, Alert, Logo, footer
  lib/                supabaseClient.js, validators.js, authMessages.js
  pages/              LandingPage, LoginPage, RegisterPage, ProfilePage and role folders
  cart/               Customer cart context and provider
supabase/schema.sql   Database script for DB-M1 only; B2 migration is in supabase/migrations/
public/_redirects      Netlify single-page-app routing rule (Vercel uses vercel.json)
tests/                Automated tests
docs/                 Test plans and notes
```

## Database overview

The live Supabase database has 8 tables, all with Row Level Security (RLS) enabled:
`profiles`, `categories`, `products`, `harvest_records`, `inventory`, `stock_movements`, `orders`, `order_items`
(`order_items` is the many-to-many junction between orders and products).

Important: `supabase/schema.sql` currently contains only the first database milestone (accounts and profiles).
The live database also contains the harvest/inventory milestone and the M3 order tables/functions. The B2 migration is in `supabase/migrations/20261212_m3_batch_b2.sql` and has **not** been executed by this package. Review the migration and its preflight instructions before running it. **Do not run `schema.sql` on the live database or rerun the DB-M3 first-install script.**

The notifications migration is `supabase/migrations/20261216_notifications.sql`. It is additive and safe to rerun. Apply it once in the Supabase SQL Editor, following `docs/NOTIFICATIONS-SETUP.md`. It adds the `notifications` table, its RLS policies, the event triggers for new orders, order status, COD payment and low stock, and the Realtime publication entry.

## Security rules in this project

- Only the publishable key is used in the browser. Data protection is done by RLS and secure database functions,
  not only by hiding buttons.
- Nobody can register as an Administrator. The signup trigger turns any role other than `farmer` into `customer`.
- Users cannot change their own role or active status. A database trigger enforces this.

## First administrator

No screen in the app can create an administrator. The project owner promotes an existing account in the
Supabase SQL Editor. This is a DATA-CHANGING operation, so run it only on purpose:

```sql
update public.profiles
set role = 'admin'
where email = 'the-account-email@example.com';
```

The account must already be registered. The database allows this change from the SQL Editor because no app user is
signed in there.

## AI assistance disclosure

_Draft for the student to review and complete honestly:_ AI assistants (Claude, by Anthropic, and ChatGPT, by OpenAI) were used as learning, planning, code-review and coding aids. The student must review, understand and be able to explain all code and SQL during the defense. List each tool and its actual contribution in the Declaration of Originality and AI-Use Table, following the school's rules.


**Privacy safeguard:** The order delivery snapshot stores the delivery address and optional coordinates only. It deliberately excludes recipient name and phone because farmers can read their own order rows while an order is pending. Buyer contact details continue to be supplied through the existing `get_order_parties()` status gate.


B2 recipient privacy: selected delivery recipient name and phone are stored in `order_delivery_contacts` (not in farmer-readable order rows). The farmer receives these details only through the status-gated `get_order_delivery_contacts(uuid[])` RPC after confirmation/preparation/out-for-delivery.

## Deployment

AGRIHUB is a single-page app (React Router), so every host must send unknown paths to `index.html`;
otherwise refreshing a page such as `/admin/orders` shows a 404 error.

| Host | Routing file | Build settings |
|---|---|---|
| Vercel | `vercel.json` (rewrite to `/index.html`) | Framework: Vite. Build command `npm run build`, output folder `dist` |
| Netlify | `public/_redirects` (`/*  /index.html  200`), copied into `dist` by the build | Build command `npm run build`, publish folder `dist` |

On both hosts add the same two environment variables (Project / Site settings): `VITE_SUPABASE_URL` and
`VITE_SUPABASE_PUBLISHABLE_KEY`. Then, in Supabase, open Authentication, URL Configuration and set the Site URL
and Redirect URLs to every live address you use (the Vercel address and the Netlify address, each with `/**`).
