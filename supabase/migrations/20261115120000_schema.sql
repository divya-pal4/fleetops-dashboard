-- FleetOps schema. Run first in the Supabase SQL editor.
-- Idempotent: safe to run more than once.
--
-- Design notes
--  * text + CHECK constraints instead of enum types: easier to evolve.
--  * trips.driver_id is kept separately from vehicles.driver_id because the
--    driver assigned to a vehicle today may differ from who drove a past trip.
--  * Only one in-progress trip per vehicle (partial unique index).
--  * trip_route_points holds the persisted GPS/road trace of each trip.

create table if not exists drivers (
  id             uuid primary key default gen_random_uuid(),
  full_name      text not null,
  phone          text,
  license_number text unique,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create table if not exists vehicles (
  id                  uuid primary key default gen_random_uuid(),
  registration_number text not null unique,
  vehicle_type        text not null,
  make_model          text,
  status              text not null default 'offline'
                      check (status in ('active', 'idle', 'offline', 'maintenance')),
  driver_id           uuid references drivers (id) on delete set null,
  energy_type         text not null default 'fuel' check (energy_type in ('fuel', 'battery')),
  energy_level        smallint not null check (energy_level between 0 and 100),
  ignition_on         boolean not null default false,
  latitude            numeric(9, 6) check (latitude between -90 and 90),
  longitude           numeric(9, 6) check (longitude between -180 and 180),
  speed_kmph          numeric(5, 1) not null default 0 check (speed_kmph >= 0),
  last_seen_at        timestamptz,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create table if not exists trips (
  id             uuid primary key default gen_random_uuid(),
  vehicle_id     uuid not null references vehicles (id) on delete cascade,
  driver_id      uuid references drivers (id) on delete set null,
  start_location text not null,
  end_location   text not null,
  start_lat      numeric(9, 6) not null,
  start_lng      numeric(9, 6) not null,
  end_lat        numeric(9, 6) not null,
  end_lng        numeric(9, 6) not null,
  distance_km    numeric(7, 2) not null check (distance_km >= 0),
  duration_min   integer not null check (duration_min >= 0),
  avg_speed_kmph numeric(5, 1) not null check (avg_speed_kmph >= 0),
  max_speed_kmph numeric(5, 1) not null check (max_speed_kmph >= 0),
  started_at     timestamptz not null,
  ended_at       timestamptz,
  status         text not null default 'completed' check (status in ('in_progress', 'completed', 'cancelled')),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  check (ended_at is null or ended_at >= started_at),
  check ((status = 'in_progress') = (ended_at is null) or status = 'cancelled')
);

create table if not exists trip_route_points (
  id          uuid primary key default gen_random_uuid(),
  trip_id     uuid not null references trips (id) on delete cascade,
  seq         integer not null check (seq >= 0),
  latitude    numeric(9, 6) not null check (latitude between -90 and 90),
  longitude   numeric(9, 6) not null check (longitude between -180 and 180),
  speed_kmph  numeric(5, 1),
  recorded_at timestamptz not null,
  created_at  timestamptz not null default now(),
  unique (trip_id, seq)
);

create table if not exists alerts (
  id           uuid primary key default gen_random_uuid(),
  vehicle_id   uuid not null references vehicles (id) on delete cascade,
  trip_id      uuid references trips (id) on delete set null,
  type         text not null check (type in ('low_fuel', 'vehicle_offline', 'overspeed', 'unusual_idle')),
  severity     text not null check (severity in ('info', 'warning', 'critical')),
  status       text not null default 'open' check (status in ('open', 'resolved')),
  description  text not null,
  triggered_at timestamptz not null default now(),
  resolved_at  timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- Indexes (unique constraints above already index registration_number and (trip_id, seq))
create index if not exists vehicles_status_idx       on vehicles (status);
create index if not exists vehicles_driver_idx       on vehicles (driver_id);
create index if not exists trips_vehicle_started_idx on trips (vehicle_id, started_at desc);
create index if not exists trips_started_idx         on trips (started_at desc);
create index if not exists trips_status_idx          on trips (status);
create unique index if not exists trips_one_in_progress_per_vehicle
  on trips (vehicle_id) where status = 'in_progress';
create index if not exists alerts_vehicle_idx        on alerts (vehicle_id);
create index if not exists alerts_status_time_idx    on alerts (status, triggered_at desc);
create index if not exists alerts_trip_idx           on alerts (trip_id);

-- Keep updated_at fresh on every update
create or replace function set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

do $$
declare t text;
begin
  foreach t in array array['drivers', 'vehicles', 'trips', 'alerts'] loop
    execute format('drop trigger if exists %I_set_updated_at on %I', t, t);
    execute format(
      'create trigger %I_set_updated_at before update on %I for each row execute function set_updated_at()',
      t, t);
  end loop;
end;
$$;
