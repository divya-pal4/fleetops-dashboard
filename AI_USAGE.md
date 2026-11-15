# AI usage

## Summary
**Claude Code (Anthropic's CLI coding agent) was the primary implementation tool and wrote most of the
code in this repository.** I did not independently write the application code. My role was to supply
the requirements, direct the work through prompts, review and decide, and to do the parts that need my
own accounts and access (Supabase, Vercel, GitHub). This file separates what the AI generated, what I
decided or did myself, what automated checks ran, and what I verified manually.

## 1. AI-generated implementation (Claude Code)
Across two sessions Claude Code:
- Designed the application architecture (page → hook → service → Supabase) and the database schema.
- Generated the SQL schema, RLS policies and table grants, the migrations, and the seed data
  (`scripts/generate-seed.mjs`, which pulls road geometry from the public OSRM service).
- Implemented the React frontend: components, pages, hooks and services.
- Implemented Supabase authentication and the data integration.
- Built the Leaflet map, vehicle markers (status shapes, clustering, legend), trip routes and the
  dashboard visualizations.
- Debugged errors, refined the UI (contrast, layout, KPI cards, responsiveness).
- Ran type-checking, linting, builds and automated tests (see section 3).
- Prepared the deployment configuration (`vercel.json`), documentation and the submission ZIP script.
- Made the git commits and the push to GitHub, on my instruction.

## 2. My contribution (decisions and actions)
- Provided the product brief and requirements.
- Guided development through prompts and follow-up instructions, and decided which changes to make
  (for example approving the added table grants, the tile-layer change and the UI refinement scope).
- Reviewed the implementation.
- Created and configured the Supabase project (including turning off "Automatically expose new tables"
  and turning on automatic RLS) and supplied credentials **locally only**; they are not in the repo.
- Ran the Supabase CLI login, link and migration push myself, and checked the database in the
  Supabase dashboard (five tables, 14 vehicles).
- Deployed the application to Vercel and set its environment variables.
- Manually checked the live application.

## 3. Automated checks (run by Claude Code)
- `tsc -b`, `oxlint` and `vite build`: run repeatedly, passing on the final code.
- **Session 1 (reported by that session; not re-run for this submission):** Playwright browser flows
  (redirect to login, bad credentials, login, session persistence, filtering, marker and trip
  selection, alert resolve, logout, a 390 px layout) against a *local stand-in* for the Supabase API on
  a local PostgreSQL loaded with the SQL files. This validated the SQL and frontend logic; it is not
  Supabase itself.
- **Session 2:** direct calls to the real Supabase project confirmed the Auth settings endpoint
  responds and that an unauthenticated request to the vehicles table is rejected (`permission denied`).
  Map markers, clusters, legend, selected state, badges and KPI card were screenshot-checked in
  headless Chrome (desktop and 390 px) on a temporary test page with placeholder data, since deleted.

## 4. Manual verification (by me)
- Migrations applied; tables and 14 vehicle rows present in Supabase.
- The deployed Vercel application works.
- Any behaviour not listed in section 3 as an automated check was verified, if at all, by me on the
  live app.

## 5. Not tested by the AI
- In session 2 Claude Code had no demo-user credentials and no browser automation, so it did **not**
  test login/logout, alert resolve/reopen, marker selection or trip-route selection on the real app
  after the UI refinement, nor the full dashboard at mobile width.
- Signed-in access under real RLS was not tested by the AI; only the anonymous rejection was.
- Seed data is synthetic. Routes follow real roads (OSRM) but are not real GPS traces. Vehicle
  positions are demo data, not live telemetry.
- Esri map tile terms of use were not reviewed for commercial or high-volume use.

## 6. What I should be able to explain
- The data flow, and why there is one React context and one fetch hook.
- Why KPIs are computed from rows, and how "need attention" is defined.
- The schema choices (partial unique index for one live trip per vehicle, `text` + CHECK vs enums).
- The RLS model: authenticated read, alert update only (columns `status`, `resolved_at`); anon has no
  access, and why the explicit grants are needed.
- How `generate-seed.mjs` produces deterministic, re-runnable seed SQL.

## 7. Chat transcripts
`submission/ai-chat-logs/` contains readable, redacted **extracts** of the two Claude Code sessions.
They are **not** raw or unmodified exports.
- `fleetops-build-session.md`: session 1, the original build.
- `fleetops-supabase-and-deployment-session.md`: session 2, Supabase integration, UI refinement,
  deployment prep and the submission documents.

What was done to them: my prompts and Claude's replies were extracted from the local session files;
secrets and personal data (Supabase keys, project URL and ref, database URLs, JWTs/tokens, passwords,
email addresses, my name, local paths, IP addresses) were replaced with `[REDACTED …]` labels. Claude's
reasoning blocks and system context are omitted, tool inputs and outputs are shortened, and file
contents and environment-file output are left out. Nothing was added or rewritten beyond redaction and
shortening. The redaction is pattern-based and was checked with automated scans and manual review of
matches; it is not a guarantee that nothing sensitive remains. Session 2's extract ends at the point of
export. The raw session files are not included. This file is a summary, not a transcript.

## 8. Verification note
AI-generated code can look right and be wrong. Items above are labelled by who ran them; anything not
listed as tested should be treated as untested.
