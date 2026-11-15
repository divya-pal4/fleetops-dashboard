# FleetOps

An internal fleet-operations dashboard for a team managing connected vehicles in Delhi NCR
(Ghaziabad, Noida, Delhi). It answers four questions at a glance: how many vehicles are
operational, where they are, what they have been doing, and which ones need attention.

> **Live demo:** <https://fleetops-dashboard-one.vercel.app>
> **Repository:** <https://github.com/divya-pal4/fleetops-dashboard>
>
> **Demo login:** the app is sign-in only (no public sign-up). Demo credentials are supplied with the
> submission, not stored in this repository.
>
> **Data note:** all vehicles, trips, routes, locations and alerts are **seeded demo data**. Vehicle
> positions are *not* live GPS telemetry; routes follow real roads but are illustrative traces.

**Stack:** React 19 · TypeScript · Vite · Tailwind CSS 3 · Supabase (Auth + PostgreSQL + RLS) ·
React Router · React Leaflet (+ markercluster) · Lucide · Recharts (one chart only) · deployed on Vercel.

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
The SQL lives in two equivalent forms (kept identical except that the seed migration omits its own
`begin`/`commit`, because the CLI wraps each migration in a transaction):

- `supabase/schema.sql`, `supabase/policies.sql`, `supabase/seed.sql`: paste into the **SQL Editor**
  and run **in this order**, or
- `supabase/migrations/*` (timestamped, same order): apply with the Supabase CLI:
  ```bash
  npx supabase login
  npx supabase link --project-ref <your-project-ref>
  npx supabase db push
  ```

What each does:
1. **schema** – tables, constraints, indexes, `updated_at` triggers
2. **policies** – Row Level Security **and table grants** for `authenticated`
3. **seed** – 10 drivers, 14 vehicles, 25 trips (893 route points), 11 alerts

All are safe to re-run. Re-running `seed.sql` in the SQL Editor refreshes the data and shifts all
timestamps so the fleet looks "live" again (handy right before a demo).

> If you create the project with **"Automatically expose new tables" turned off** (as this project
> did), tables get no API grants by default. `policies.sql` therefore grants `usage` on schema
> `public`, `select` on the five tables, and `update (status, resolved_at)` on `alerts` to
> `authenticated`. `anon` gets nothing.

### 1.3 Create the demo account
**Authentication → Users → Add user → Create new user**: enter an email and a password of your
choice, and tick **Auto Confirm User**.

> There is deliberately no public sign-up screen: this is an internal tool, so accounts are
> created by an admin in the Supabase dashboard.

### 1.4 Environment variables
```bash
cp .env.example .env.local
```
Fill in **Project Settings → API**:
```
VITE_SUPABASE_URL=https://<your-ref>.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=<publishable key>   # legacy VITE_SUPABASE_ANON_KEY also works
```
Use the **publishable (anon)** key only. Never put a `service_role`/secret key in the frontend; with
RLS the publishable key is safe to ship because it can read nothing until a user signs in.
`.env.local` is git-ignored.

### 1.5 Run locally
```bash
npm install
npm run dev        # http://localhost:5173
npm run lint       # oxlint
npm run build      # type-check (tsc -b) + production build
```
Without `.env.local` the app shows a setup screen instead of crashing.

### Deploying (Vercel)
`vercel.json` sets the build (`npm run build`, output `dist`) and rewrites all paths to
`/index.html` (React Router uses client-side routes). In the Vercel project settings add
`VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`, and add the deployed URL under Supabase
**Authentication → URL Configuration**.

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
- **Map tiles:** Esri "World Dark Gray Base": natively dark and low-detail, so no CSS filter and
  less label clutter than OpenStreetMap; attribution is kept. (CARTO's dark tiles were tried first
  but now require an API key; OSM + a CSS invert filter was the original approach.) Esri tiles stop
  at zoom 16 and have usage terms to check for high-volume or commercial use.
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
role gets nothing (no grants, no policies). The only write the browser performs is resolving/
reopening an alert, so that is the only write policy, and the column grant limits it to `status`
and `resolved_at`. All other writes (seeding, ingestion) happen with elevated privileges, never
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
- Markers differ by **shape and glyph as well as colour** (active = circle + arrow, idle = square +
  pause, offline = hollow circle + slash, maintenance = diamond + plus); the same glyphs appear in
  the legend, status badges and status summary.
- Overlapping vehicles **cluster** (`leaflet.markercluster`); the selected vehicle is drawn outside
  the cluster in a light ring so it always stays visible.
- Click-to-select, selection from the vehicle list/panel, a vehicle info panel with recent trips,
  polylines from persisted points, A/B start-end markers (hollow B = planned destination of a live
  trip), and a camera that fits the route (or centres the vehicle) around the info panel.
- KPI cards show current counts only. No trend arrows: there is no historical series to back them.

---

## 3. Testing performed

**Checks run on the final code:** `tsc -b` (strict TypeScript), `oxlint` and `vite build` pass.

**Against the real Supabase project:** the Auth settings endpoint responds; an unauthenticated
(`anon`) request to `/rest/v1/vehicles` is rejected with `permission denied` (so the public key
alone reads nothing); migrations were applied with the CLI and the five tables and 14 vehicles were
confirmed in the Supabase dashboard; the app is deployed on Vercel and was confirmed working by the
author.

**UI refinement pass:** map markers, clustering, legend, selected state, status badges and KPI card
were checked in headless Chrome at desktop and 390 px widths on a temporary test page (since
deleted). That page used placeholder markers; it was not run against the live data.

**Earlier development run (reported by the earlier AI session, not re-run for this submission):**
Playwright flows (redirect to `/login`, bad credentials, login, session persistence, filtering,
marker/trip selection, alert resolve, logout, 390 px layout) against a *local stand-in* for the
Supabase API backed by a local PostgreSQL loaded with the real SQL files. That validated the SQL and
frontend logic but is not Supabase itself.

**Not independently re-tested after the UI refinement pass:** the full login/logout, alert
resolve/reopen and trip-route flows through the real UI with automation. Please sanity-check them on
the live demo.

## 4. Known limitations
- No realtime subscription; use the **Refresh** button (data is read on page load).
- Whole-table fetches and in-memory filtering suit this dataset size, not thousands of vehicles.
- Vehicle positions and routes are seeded demo data, not live telemetry; route traces are simplified road geometry from OSRM, not recorded GPS.
- Only alerts are writable from the UI; vehicles/trips are read-only.

See [`AI_USAGE.md`](AI_USAGE.md) for how AI was used on this project.

## 5. Submission ZIP
```bash
./scripts/make-submission-zip.sh      # creates ../bytebeam-fleet-dashboard-submission.zip
```
Excludes `node_modules`, `dist`, `.git`, `.env*` (the example file is included).
