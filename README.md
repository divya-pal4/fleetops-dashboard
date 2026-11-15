# FleetOps

An internal fleet-operations dashboard for a team managing connected vehicles in Delhi NCR
(Ghaziabad, Noida, Delhi). It answers four questions at a glance: how many vehicles are
operational, where they are, what they have been doing, and which ones need attention.

**Stack:** React 19 · TypeScript · Vite · Tailwind CSS 3 · Supabase (Auth + PostgreSQL + RLS) ·
React Router · React Leaflet / OpenStreetMap · Lucide · Recharts (one chart only).

| Screen | Route | What it does |
|---|---|---|
| Login | `/login` | Supabase email + password auth |
| Fleet Overview | `/` | KPIs, live fleet map, status summary, active alerts, recent trips, activity feed |
| Vehicles | `/vehicles` | Searchable / filterable vehicle table |
| Vehicle Details | `/vehicles/:id` | Map, driver, fuel, trips with route inspection, alerts |
| Trip History | `/trips` | Filterable trip table, route on map, speed profile |
| Alerts | `/alerts` | Open/resolved alerts, severity filter, resolve/reopen, link to vehicle |

---

## 1. Setup (about 10 minutes)

### 1.1 Create a Supabase project
1. Create a free project at <https://supabase.com>.
2. **Authentication → Providers → Email**: keep Email enabled. For the demo it is easiest to turn
   **off** "Confirm email" (otherwise the demo user must click a confirmation link).

### 1.2 Create the database
Open **SQL Editor** and run these three files **in order** (paste each, press Run):

1. `supabase/schema.sql`   – tables, constraints, indexes, `updated_at` triggers
2. `supabase/policies.sql` – Row Level Security
3. `supabase/seed.sql`     – 10 drivers, 14 vehicles, 25 trips (893 route points), 11 alerts

All three are safe to re-run. Re-running `seed.sql` refreshes the data and shifts all timestamps
so the fleet looks "live" again (handy right before a demo).

### 1.3 Create the demo account
**Authentication → Users → Add user → Create new user**
- Email: `demo@fleetops.test` (any email works)
- Password: choose one
- Tick **Auto Confirm User**

> There is deliberately no public sign-up screen: this is an internal tool, so accounts are
> created by an admin in the Supabase dashboard.

### 1.4 Configure the frontend
```bash
cp .env.example .env.local
```
Fill in **Project Settings → API**:
```
VITE_SUPABASE_URL=https://<your-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<anon / publishable key>
```
Use the **anon** key only. Never put the `service_role` key in the frontend; with RLS the anon key
is safe to ship because it can read nothing until a user signs in.

### 1.5 Run
```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check + production build
```
Sign in with the demo account. Without `.env.local` the app shows a setup screen instead of crashing.

### Deploying (optional)
Any static host works (Vercel / Netlify): build command `npm run build`, output `dist`, and set the
two `VITE_` variables in the host's settings. Add a rewrite of all paths to `/index.html` (React
Router uses client-side routes), and add the deployed URL under **Authentication → URL Configuration**.

---

## 2. How it works (read this before presenting)

### Architecture
```
src/
  pages/        one component per route; owns the page layout and filter state
  components/   layout/ ui/ dashboard/ vehicles/ trips/ map/ — presentational pieces
  services/     the ONLY code that talks to Supabase (vehicles, trips, alerts)
  hooks/        useAsync (the single fetch-effect) + small domain hooks
  lib/          supabase client, auth provider/context
  types/        hand-written row types mirroring schema.sql
  utils/        formatting, status colours, geo, activity feed builder
```
Data flow is deliberately boring: `page → useVehicles()/useTrips()/useAlerts() → services/* →
supabase`. Filtering and KPI maths happen in the page from the fetched rows. The fleet is small
(14 vehicles, 25 trips), so we fetch whole tables and filter in memory instead of building
paging/caching machinery.

### Key decisions
- **One context only** (`AuthProvider`) because the session is needed by routes, header and login.
  Everything else is hooks + props.
- **`useAsync` is the only data-fetching `useEffect`.** It derives `loading` instead of storing it,
  ignores stale responses, and supports `reload()`.
- **Selection state lives in the URL where it should be linkable**: the dashboard reads
  `?vehicle=<id>`, so "Map" in the vehicles table and alert links deep-link to a selected vehicle.
- **Route points are fetched lazily** for the selected trip only (`trip_route_points`), not with the
  trip list.
- **KPIs are computed, never hardcoded.** Active / idle = count of `vehicles.status`.
  *Need attention* = number of distinct vehicles with at least one **open** alert.
- **Activity feed is derived** from trip start/end times and alert times, so it can't drift from the
  real data and needs no extra table.
- **Dark map:** OpenStreetMap tiles are light; a CSS filter on the tile pane darkens them
  (`index.css`, `.map-dark`). Tiles are still OSM and attribution is kept.
- **Recharts is used once** (speed profile of the selected trip, from persisted route points, with
  the 80 km/h limit line), lazy-loaded so it doesn't weigh on first paint.

### Database (`supabase/schema.sql`)
`drivers` ← `vehicles` ← `trips` ← `trip_route_points`, plus `alerts` (→ vehicle, optional → trip).
- UUID primary keys, foreign keys, `numeric`/`timestamptz` types, `created_at`/`updated_at`
  (trigger-maintained), CHECK constraints on status/range columns, and indexes for the access
  patterns used (status, vehicle+time, open alerts).
- A **partial unique index** allows only one `in_progress` trip per vehicle, and `trips` has a
  check tying `ended_at` to status. This encodes the consistency rule "a vehicle can't be on two
  trips at once".
- `trips.driver_id` is separate from `vehicles.driver_id`: today's assigned driver isn't
  necessarily who drove a past trip.
- Status columns are `text` + CHECK rather than enum types (easier to evolve with migrations).

### Row Level Security (`supabase/policies.sql`)
RLS is enabled on every table. Signed-in (`authenticated`) users can read everything; the `anon`
role gets nothing. The only write the browser performs is resolving/reopening an alert, so that is
the only write policy. All other writes (seeding, ingestion) happen with elevated privileges, never
from the frontend. This is the simple internal-team model the brief asked for; a multi-tenant
product would add an organisation column and scope every policy by it.

### Seed data and routes (`supabase/seed.sql`)
`seed.sql` is **generated** by `scripts/generate-seed.mjs` and is plain SQL you can read and run.
- **Routes are real road geometry**, not random and not straight lines. The generator asks the public
  OSRM routing service (OpenStreetMap road data) for the driving route between named places in
  Delhi/Noida/Ghaziabad, simplifies it, derives per-point speeds/times, and stores it. Responses are
  cached in `scripts/route-cache.json`, so regenerating is offline and deterministic.
- These are **road-following illustrative traces, not real GPS recordings**. Speeds, times and
  vehicle details are synthetic.
- **Consistent by construction**: active vehicles have exactly one in-progress trip and sit at its
  last route point; offline/maintenance vehicles have none and sit where their last trip ended;
  idle vehicles have ignition on; every alert is derived from the vehicle/trip facts it describes
  (e.g. the overspeed alert quotes the trip's real max speed).
- **Re-runnable**: every row has a deterministic UUID and is upserted (`ON CONFLICT … DO UPDATE`).
- To change the data: edit the vehicle/stop lists at the top of the script, then
  `node scripts/generate-seed.mjs`.

### Map (`components/map/`)
Status-coloured markers (green active, amber idle, grey offline, violet maintenance), click-to-select,
selection from the vehicle list/panel, a vehicle info panel with its recent trips, polylines from
persisted points, A/B start-end markers (hollow B = planned destination of a live trip), and the
camera auto-centres/fits on selection (route takes priority over vehicle; it frames around the
info panel).

---

## 3. Testing performed

Automated checks run during development: `tsc -b` (strict TypeScript, no `any`), `oxlint`,
`vite build`.

Browser-tested with Playwright against the real UI: unauthenticated redirect to `/login`, bad
credentials error, login with redirect back to the requested page, session persistence across reload,
vehicle search and status filtering, marker click → panel, trip select → polyline + A/B markers,
vehicle details, trip history selection, alert resolve persisting to the database, logout and
re-protection, and a 390 px mobile layout with no horizontal page scroll.

**Honest caveat:** that browser run used a local stand-in for Supabase's REST/Auth endpoints backed
by an in-process PostgreSQL loaded with the *real* `schema.sql`, `policies.sql` and `seed.sql`
(including a re-run of the seed to prove idempotency). It validated the SQL and the frontend, but it
is **not** Supabase itself: RLS enforcement and real Auth must be confirmed on your project.
Quick check after setup: sign in, open the dashboard (14 vehicles), then sign out and confirm
`/` redirects to `/login`.

## 4. Known limitations
- No realtime subscription; use the **Refresh** button (data is read on page load).
- Whole-table fetches and in-memory filtering suit this dataset size, not thousands of vehicles.
- Route traces are simplified road geometry from OSRM, not recorded GPS.
- Only alerts are writable from the UI; vehicles/trips are read-only.

See [`AI_USAGE.md`](AI_USAGE.md) for how AI was used on this project.

## 5. Submission ZIP
```bash
./scripts/make-submission-zip.sh      # creates ../bytebeam-fleet-dashboard-submission.zip
```
Excludes `node_modules`, `dist`, `.env*` (the example file is included) — a few hundred KB.
Before sending: confirm no `.env.local` is inside (`unzip -l … | grep env`), and tell the reviewer to
follow section 1.
