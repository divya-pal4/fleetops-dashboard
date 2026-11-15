# AI usage

## Tool
Claude Code (Anthropic's CLI agent) wrote the code in this repository from a detailed product brief
supplied by me (the candidate). It ran inside the project directory, created and edited the files,
ran the build/type-check/linter, and drove a headless browser to test the UI.

## What the AI did
- Chose the architecture (page → hook → service → Supabase), schema, RLS model and design tokens.
- Wrote the SQL (`schema.sql`, `policies.sql`) and the seed generator (`scripts/generate-seed.mjs`),
  which fetches road geometry from the public OSRM service to produce the persisted routes.
- Implemented all React screens, the Leaflet map behaviour and the Supabase auth flow.
- Tested: type-check, lint, production build, a PostgreSQL run of all SQL files (including re-running
  the seed), and Playwright flows (login, protected routes, filtering, marker/trip selection, route
  rendering, alert resolve, logout, mobile width).
- Found and fixed issues by looking at screenshots: a stretched map card on the vehicle page,
  clipped table columns, mobile grid overflow, and map framing hidden behind the info panel.

## What the AI did NOT / could not do
- It had no Supabase credentials, so **it did not create or verify a real Supabase project, real
  Auth, or real RLS enforcement.** Browser testing used a local stand-in API on a local Postgres
  loaded with the real SQL (see README §3). Nothing was deployed.
- Seed data is synthetic. Routes follow real roads but are not real GPS traces.

## What I should be able to explain (and review)
- The data flow and why there is only one React context and one fetch hook.
- Why KPIs are computed from rows, and how "need attention" is defined.
- The schema choices (partial unique index for one live trip per vehicle, `text`+CHECK vs enums).
- The RLS model: authenticated read, alert update only; anon has no access.
- How `generate-seed.mjs` produces deterministic, re-runnable seed SQL.

## Verification note
AI-generated code can look right and be wrong. Everything above that is marked as tested was run;
anything involving the live Supabase project must be confirmed by following the README checklist.
