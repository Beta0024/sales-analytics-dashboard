# Order Line — Sales Dashboard

A full-stack analytics dashboard built on Next.js (App Router), TypeScript,
Tailwind CSS, and Recharts, serving ~300K order line-items from a
pre-indexed SQLite database (`orders.db`).

## Stack

- **Frontend**: Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, Recharts
- **Backend**: Next.js API routes (`src/app/api/*`), running server-side against SQLite
- **Data layer**: `better-sqlite3` reading `orders.db` (built by `build_orders_db.py`)

## Getting started

```bash
npm install
npm run dev       # http://localhost:3000
```

`orders.db` must sit in the project root (already included). If you need to
regenerate it from a fresh `data.xlsx`, use the companion script:

```bash
python build_orders_db.py --input data.xlsx --output orders.db
```

### Production build

```bash
npm run build
npm start
```

## Architecture decisions

- **Why SQLite, not a heavier RDBMS**: at ~300K rows / ~110K orders, SQLite
  comfortably handles the read-heavy, single-writer workload this dashboard
  needs. It requires zero infrastructure (no separate DB server to
  provision or pay for), ships as a single file that's trivial to deploy
  alongside the app, and — with the right indexes — answers aggregate
  queries in single-digit milliseconds. Postgres/MySQL would only start to
  pay for their operational overhead at a much larger scale or if the app
  needed concurrent writes.
- **Why pre-built indexes, not query-time scanning**: `orders.db` is built
  offline by `build_orders_db.py`, which indexes `Order_Datetime`,
  `Outlet_Name`, `Group`, `BillNo`, `Order_Type`, and a composite
  `(Order_Datetime, Outlet_Name)` index for the common "date range + outlet"
  filter combination. Indexes are created *after* the bulk data load
  (much faster than incremental indexing during insert).
- **Pre-aggregated `bill_totals` table**: in addition to the line-item
  detail table (`order_items`), the build script produces a `bill_totals`
  table (one row per order) so order-level metrics don't require
  re-aggregating 300K rows per request. The current dashboard API routes
  query `order_items` directly (since every chart/KPI needs `Group`-level
  or `Line_Total` detail), but `bill_totals` is available for any
  order-level view that doesn't need line-item granularity.
- **Read-only DB connection**: the API routes open `orders.db` with
  `{ readonly: true }`. The dashboard never writes, so this avoids
  accidental mutation and lets the same file be safely reused across
  concurrent serverless function instances.
- **Client-side data fetching over server components**: `page.tsx` is a
  client component that re-fetches all five data API routes whenever
  filters change, using `AbortController` to cancel in-flight requests on
  rapid filter changes. This was chosen over server-side rendering with
  `searchParams` so filter changes feel instant (no full page navigation)
  and so per-chart loading states are possible.
- **Shared filter-builder (`src/lib/db.ts`)**: every API route builds its
  `WHERE` clause through one `buildWhere()` helper, using parameterized
  queries (never string-interpolated user input) so filter logic — and
  SQL-injection safety — stays consistent across all six endpoints.

## Trade-offs and assumptions

- The dataset's full date range (2025-06-17 to 2026-06-16, 365 distinct
  days) is queried at **daily** granularity for the trend chart. This is
  fine for the current data volume; if the dataset grew to multi-year
  scope, the trend endpoint would need a `groupBy=day|week|month` param to
  keep the line chart from getting too dense.
- KPI values (revenue, orders, avg bill) and all charts respond to the
  *same* filter state (date range, outlet, category) for a fully
  cross-filtered dashboard, rather than each chart having independent
  filters.
- `Settlement` is treated as a flat channel dimension (Cash/Card/Coupon,
  SwiggyPay, ZomatoPay, Dineout) — no assumption is made about which are
  delivery-aggregator vs. in-house payments, since that mapping wasn't
  specified in the source data.
- Currency formatting assumes INR (₹), inferred from the outlet names
  (Bengaluru neighborhoods) and price magnitudes in the sample data.

## API routes

| Route | Purpose |
|---|---|
| `GET /api/meta` | Filter dropdown options (outlets, categories) + date bounds |
| `GET /api/kpis` | Total revenue, total orders, avg bill value, top category |
| `GET /api/trends` | Daily revenue + order count series |
| `GET /api/categories` | Revenue by menu category |
| `GET /api/outlets-chart` | Revenue by outlet |
| `GET /api/settlement` | Revenue by settlement/payment channel |

All routes accept optional query params: `from`, `to` (YYYY-MM-DD),
`outlet`, `category`.

## Deployment

This is a standard Next.js app and deploys to Vercel, Render, Railway, or
any Node.js host. One deployment note: `better-sqlite3` is a native
module (`serverExternalPackages` in `next.config.js` keeps it out of the
webpack bundle), so make sure the target platform builds/installs on
Linux x64 (Vercel and Railway do this automatically). Ensure `orders.db`
is included in the deployed bundle — it's a static asset the API routes
read from disk at request time, not something regenerated at build time.

## Known security posture

- `next` is pinned to `15.5.23`, the latest patched release covering the
  December 2025 Next.js / React Server Components CVE wave (14.x is EOL).
- All SQL is parameterized — no raw string interpolation of user input.
