-- FleetOps Row Level Security. Run after schema.sql. Idempotent.
--
-- Model: a simple internal-team setup. Anyone who can sign in (the
-- `authenticated` role) can read everything. The anonymous role gets nothing,
-- so the public anon key alone cannot read fleet data.
-- The only write the app performs is resolving/reopening an alert, so that is
-- the only write policy. Fleet data is otherwise written by the seed script /
-- backend ingestion running with elevated privileges (never from the browser).

alter table drivers           enable row level security;
alter table vehicles          enable row level security;
alter table trips             enable row level security;
alter table trip_route_points enable row level security;
alter table alerts            enable row level security;

drop policy if exists "authenticated read drivers"  on drivers;
drop policy if exists "authenticated read vehicles" on vehicles;
drop policy if exists "authenticated read trips"    on trips;
drop policy if exists "authenticated read points"   on trip_route_points;
drop policy if exists "authenticated read alerts"   on alerts;
drop policy if exists "authenticated update alerts" on alerts;

create policy "authenticated read drivers"  on drivers           for select to authenticated using (true);
create policy "authenticated read vehicles" on vehicles          for select to authenticated using (true);
create policy "authenticated read trips"    on trips             for select to authenticated using (true);
create policy "authenticated read points"   on trip_route_points for select to authenticated using (true);
create policy "authenticated read alerts"   on alerts            for select to authenticated using (true);

create policy "authenticated update alerts" on alerts
  for update to authenticated using (true) with check (true);

-- Table privileges: Supabase grants broad defaults, so be explicit and minimal.
revoke all on drivers, vehicles, trips, trip_route_points, alerts from anon;
revoke insert, update, delete on drivers, vehicles, trips, trip_route_points from authenticated;
revoke insert, delete on alerts from authenticated;

grant usage on schema public to authenticated;
grant select on drivers, vehicles, trips, trip_route_points, alerts to authenticated;
grant update (status, resolved_at) on alerts to authenticated;
