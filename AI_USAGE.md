# AI usage

## Tool
Claude Code (Anthropic's CLI agent), run inside this project directory over two working sessions.
I (the candidate) directed the work; the AI wrote and edited files and ran commands I approved.

## Session 1: initial build
From a detailed product brief I supplied, the AI:
- chose the architecture (page → hook → service → Supabase), schema, RLS model and design tokens;
- wrote the SQL (`schema.sql`, `policies.sql`), the seed generator (`scripts/generate-seed.mjs`,
  which fetches road geometry from the public OSRM service) and all React screens, the Leaflet map
  behaviour and the Supabase auth flow;
- ran type-check, lint and build, and (as it reported) Playwright flows against a local stand-in
  for the Supabase API on a local PostgreSQL loaded with the real SQL files.

## Session 2: connecting to real Supabase, UI refinement, deployment prep
- **SQL review:** the AI reviewed the three SQL files against the project settings I used ("Automatically
  expose new tables" off). It found that `policies.sql` had RLS policies but **no table grants**, so
  signed-in users would have been denied. I approved adding three grants (usage, select, and
  column-limited update on `alerts`).
- **Migrations:** the AI copied the SQL into three ordered files under `supabase/migrations/`
  (removing `begin`/`commit` from the seed copy). **I ran the Supabase CLI login/link/push myself.**
- **Frontend config:** the client read `VITE_SUPABASE_ANON_KEY`; the AI added
  `VITE_SUPABASE_PUBLISHABLE_KEY` (old name still works) and updated `.env.example`. I created the
  real `.env.local` values.
- **Debugging:** an "Invalid API key" response was traced to a mis-copied key; I re-copied it.
- **UI refinement:** larger status-specific marker shapes, clustering (`leaflet.markercluster`), a
  legend, a different low-detail dark tile layer (Esri; CARTO's was tried and rejected because it
  returned an API-key watermark), higher-contrast secondary text, a rebalanced dashboard layout and
  a simplified KPI card. No trend indicators were added because there is no historical data.
- **Repo and deploy prep:** `.gitignore` additions, `git init`, `vercel.json`, the initial commit and
  the push to GitHub, each on my instruction. I deployed to Vercel and set its environment variables.
- **Docs:** this file and the README were updated by the AI and are for me to review.

## What was verified, and by whom
Verified by the AI in session 2 (commands actually run):
- `tsc -b`, `oxlint` and `vite build` pass.
- Against my real project: the Auth settings endpoint returns 200, and an unauthenticated request to
  `/rest/v1/vehicles` is rejected with `permission denied`.
- Map markers, cluster, legend, selected state, badges and KPI card were screenshot-checked in
  headless Chrome (desktop and 390 px) on a temporary test page with placeholder data, since deleted.

Verified by me: migrations applied; all five tables and 14 vehicles present in Supabase; the
deployed Vercel app works.

## Limitations: not tested by the AI
- The AI had **no demo-user credentials** and no browser automation in session 2, so it did **not**
  test login/logout, alert resolve/reopen, vehicle-marker selection or trip-route selection on the
  real app after the UI refinement, nor the full mobile layout of the dashboard. The Playwright
  results above are from session 1 against a stand-in API and were not re-run.
- Real RLS enforcement was confirmed only for the anonymous case. Signed-in reads and the alert
  update rely on the policies and grants as written.
- Seed data is synthetic. Routes follow real roads (OSRM) but are not real GPS traces. Vehicle
  positions are demo data, not live telemetry.
- Esri map tile terms of use were not reviewed for commercial or high-volume use.

## What I should be able to explain
- The data flow, and why there is one React context and one fetch hook.
- Why KPIs are computed from rows, and how "need attention" is defined.
- The schema choices (partial unique index for one live trip per vehicle, `text` + CHECK vs enums).
- The RLS model: authenticated read, alert update only (columns `status`, `resolved_at`); anon has
  no access, and why the explicit grants are needed.
- How `generate-seed.mjs` produces deterministic, re-runnable seed SQL.

## Chat logs
Claude Code transcripts exist locally but are **not** included in this repository (see the
submission notes). This file is a summary, not a transcript.

## Verification note
AI-generated code can look right and be wrong. Anything marked tested above was actually run;
everything else should be confirmed on the live demo.
