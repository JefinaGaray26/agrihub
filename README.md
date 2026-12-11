# AGRIHUB: Smart Agricultural Harvest, Inventory & Marketplace Management System

An individual academic final project (Web Development + Database Management).
AGRIHUB connects farmers and customers: farmers record harvests and manage stock, customers browse and order,
and administrators oversee the system. Payment is **Cash on Delivery only**; AGRIHUB records payment status but
never processes money.

- **Student:** _[write your full name here]_
- **Live URL:** _not deployed yet_
- **Repository:** _[add your GitHub link]_

## Project status (kept honest)

| Area | Status |
|---|---|
| Registration, login, logout, session persistence | Built. Browser testing: see `docs/M1-TEST-PLAN.md` |
| Profile viewing and editing | Built |
| Role-based route guards (Admin / Farmer / Customer) | Built |
| Farmer module: products, harvests, inventory, stock history, manual stock adjustment, dashboard | Built. Browser testing: see the test plans in `docs/` (`M2-TEST-PLAN.md`, `M2-BATCH-B-TEST-PLAN.md`, `M2-BATCH-C-TEST-PLAN.md`) |
| Farmer order handling and COD confirmation | Not built yet (needs the order milestones) |
| Customer marketplace browsing (search, category filter, pages, product details) | Built. Browser testing: see `docs/M3-BATCH-A-TEST-PLAN.md` |
| Customer cart, checkout and order tracking | Not built yet |
| Administrator module (users, categories, monitoring) | Not built yet |
| Vercel deployment | Not done yet |

The Customer and Administrator dashboards are placeholders until their milestones are finished.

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
supabase/schema.sql   Database script for DB-M1 only (see the note below)
tests/                Automated tests
docs/                 Test plans and notes
```

## Database overview

The live Supabase database has 8 tables, all with Row Level Security (RLS) enabled:
`profiles`, `categories`, `products`, `harvest_records`, `inventory`, `stock_movements`, `orders`, `order_items`
(`order_items` is the many-to-many junction between orders and products).

Important: `supabase/schema.sql` currently contains only the first database milestone (accounts and profiles).
The live database also contains the harvest/inventory milestone and the orders/checkout milestone.
A complete, verified database history will be added in a later milestone. **Do not run `schema.sql` on the live database.**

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

_Draft for the student to review and complete honestly:_ an AI assistant (Claude, by Anthropic) was used as a
learning, planning and coding aid. The student must be able to explain all code and SQL during the defense.
List exactly what the assistant helped with in the Declaration of Originality and AI-Use Table.
