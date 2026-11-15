// Generates supabase/seed.sql.
//
// Why a script? Trip routes must follow real roads and must be persisted, not
// random. This script asks the public OSRM routing service for the road
// geometry between named Delhi-NCR places (cached in scripts/route-cache.json,
// so reruns are offline and deterministic), then writes plain SQL.
//
// Usage: node scripts/generate-seed.mjs
//
// All timestamps in the SQL are relative to now() so the demo always looks
// "live". Every row has a deterministic UUID, so re-running seed.sql updates
// rows in place instead of duplicating them.

import { createHash } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const CACHE_FILE = join(root, 'scripts', 'route-cache.json')
const OUT_FILE = join(root, 'supabase', 'seed.sql')

// ---------------------------------------------------------------- helpers
const uuid = (kind, key) => {
  const h = createHash('md5').update(`fleetops:${kind}:${key}`).digest('hex')
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`
}
const q = (s) => (s === null || s === undefined ? 'null' : `'${String(s).replace(/'/g, "''")}'`)
const ago = (seconds) => `now() - (${Math.round(seconds)} * interval '1 second')`
const round = (n, d) => Number(n.toFixed(d))

function mulberry32(seed) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const rand = mulberry32(20261114)

const haversineKm = (a, b) => {
  const R = 6371
  const dLat = ((b[1] - a[1]) * Math.PI) / 180
  const dLng = ((b[0] - a[0]) * Math.PI) / 180
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a[1] * Math.PI) / 180) * Math.cos((b[1] * Math.PI) / 180) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(s))
}

// Ramer–Douglas–Peucker on [lng, lat] pairs, to keep stored routes compact.
function simplify(points, tol) {
  const keep = new Array(points.length).fill(false)
  keep[0] = keep[points.length - 1] = true
  const stack = [[0, points.length - 1]]
  const dist = (p, a, b) => {
    const dx = b[0] - a[0]
    const dy = b[1] - a[1]
    if (dx === 0 && dy === 0) return Math.hypot(p[0] - a[0], p[1] - a[1])
    const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy)))
    return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy))
  }
  while (stack.length) {
    const [s, e] = stack.pop()
    let max = 0
    let idx = -1
    for (let i = s + 1; i < e; i++) {
      const d = dist(points[i], points[s], points[e])
      if (d > max) {
        max = d
        idx = i
      }
    }
    if (max > tol && idx !== -1) {
      keep[idx] = true
      stack.push([s, idx], [idx, e])
    }
  }
  return points.filter((_, i) => keep[i])
}

// ------------------------------------------------------------------ places
const PLACES = {
  depot: { name: 'Sahibabad Industrial Area, Ghaziabad', lat: 28.677, lng: 77.365 },
  rne: { name: 'Raj Nagar Extension, Ghaziabad', lat: 28.6916, lng: 77.4338 },
  indirapuram: { name: 'Shipra Mall, Indirapuram, Ghaziabad', lat: 28.6358, lng: 77.369 },
  vaishali: { name: 'Vaishali Metro Station, Ghaziabad', lat: 28.645, lng: 77.34 },
  mohannagar: { name: 'Mohan Nagar, Ghaziabad', lat: 28.66, lng: 77.411 },
  sec62: { name: 'Sector 62, Noida', lat: 28.628, lng: 77.3649 },
  sec18: { name: 'Sector 18, Noida', lat: 28.5708, lng: 77.3261 },
  sec142: { name: 'Sector 142, Noida', lat: 28.509, lng: 77.414 },
  filmcity: { name: 'Film City, Sector 16A, Noida', lat: 28.58, lng: 77.314 },
  knowledgepark: { name: 'Knowledge Park, Greater Noida', lat: 28.4744, lng: 77.504 },
  anandvihar: { name: 'Anand Vihar ISBT, Delhi', lat: 28.6469, lng: 77.3158 },
  cp: { name: 'Connaught Place, Delhi', lat: 28.6315, lng: 77.2167 },
  nehruplace: { name: 'Nehru Place, Delhi', lat: 28.5494, lng: 77.2519 },
  lajpatnagar: { name: 'Lajpat Nagar, Delhi', lat: 28.5677, lng: 77.2433 },
  igi: { name: 'IGI Airport Cargo, Delhi', lat: 28.5562, lng: 77.0999 },
  azadpur: { name: 'Azadpur Mandi, Delhi', lat: 28.7075, lng: 77.174 },
  okhla: { name: 'Okhla Industrial Area Phase 1, Delhi', lat: 28.53, lng: 77.275 },
}

// ----------------------------------------------------------------- drivers
const DRIVERS = [
  ['Rajesh Kumar', '+91 98100 11234', 'UP1420180034521'],
  ['Amit Sharma', '+91 98111 22345', 'UP1420190045632'],
  ['Sandeep Yadav', '+91 98912 33456', 'UP1620170056743'],
  ['Mohd. Imran', '+91 98731 44567', 'DL0420180067854'],
  ['Vikram Singh', '+91 99100 55678', 'UP1420200078965'],
  ['Neha Chauhan', '+91 98999 66789', 'DL0920190089076'],
  ['Suresh Tyagi', '+91 98718 77890', 'UP1620160090187'],
  ['Anil Chaudhary', '+91 98101 88901', 'UP1420210001298'],
  ['Deepak Rawat', '+91 98733 99012', 'UP1620190012309'],
  ['Pankaj Mishra', '+91 99588 10123', 'DL0820180023410'],
].map(([name, phone, licence], i) => ({ id: uuid('driver', i + 1), name, phone, licence }))

// ---------------------------------------------------------------- vehicles
// state decides how the current position / last-seen are derived:
//   active      -> last pair of `stops` is an in-progress trip at `progress`
//   idle        -> parked at final stop, ignition on, last trip ended `endedAgoMin` ago
//   offline     -> parked at final stop, no signal since shortly after trip end
//   maintenance -> parked at the workshop (final stop), ignition off
// gapsMin[k] = minutes between the end of trip k and the start of trip k+1.
const VEHICLES = [
  { reg: 'UP14 GT 4821', model: 'Tata Ace Gold', type: 'Mini Truck', energy: 'fuel', level: 64, driver: 0, state: 'active', stops: ['depot', 'sec62', 'sec18', 'nehruplace'], progress: 0.45, gapsMin: [40, 55] },
  { reg: 'UP14 CX 7730', model: 'Mahindra Bolero Pickup', type: 'Pickup', energy: 'fuel', level: 48, driver: 1, state: 'active', stops: ['rne', 'indirapuram', 'anandvihar'], progress: 0.6, gapsMin: [35], overspeedTrip: 0 },
  { reg: 'UP16 AT 2095', model: 'Tata Ace EV', type: 'Electric Van', energy: 'battery', level: 71, driver: 2, state: 'active', stops: ['sec142', 'sec18', 'cp'], progress: 0.3, gapsMin: [50] },
  { reg: 'DL1L AB 3342', model: 'Eicher Pro 2049', type: 'Light Truck', energy: 'fuel', level: 57, driver: 3, state: 'active', stops: ['azadpur', 'anandvihar', 'okhla'], progress: 0.5, gapsMin: [45], overspeedTrip: 0 },
  { reg: 'UP14 FD 1187', model: 'Maruti Eeco Cargo', type: 'Delivery Van', energy: 'fuel', level: 19, driver: 4, state: 'active', stops: ['depot', 'mohannagar', 'indirapuram', 'vaishali'], progress: 0.7, gapsMin: [900, 30] },
  { reg: 'DL1L CT 9016', model: 'Mahindra Jeeto', type: 'Mini Truck', energy: 'fuel', level: 82, driver: 5, state: 'active', stops: ['cp', 'lajpatnagar', 'igi'], progress: 0.35, gapsMin: [40] },
  { reg: 'UP16 BN 5560', model: 'Mahindra Supro', type: 'Mini Truck', energy: 'fuel', level: 38, driver: 6, state: 'idle', stops: ['depot', 'filmcity', 'sec62'], endedAgoMin: 52, gapsMin: [60] },
  { reg: 'UP14 KM 3308', model: 'Toyota Innova Crysta', type: 'SUV', energy: 'fuel', level: 66, driver: 7, state: 'idle', stops: ['vaishali', 'anandvihar', 'cp'], endedAgoMin: 18, gapsMin: [1100] },
  { reg: 'UP16 EV 1204', model: 'Tata Ace EV', type: 'Electric Van', energy: 'battery', level: 13, driver: 8, state: 'idle', stops: ['sec62', 'sec142', 'knowledgepark'], endedAgoMin: 11, gapsMin: [45] },
  { reg: 'UP14 HT 6642', model: 'Tata 407', type: 'Light Truck', energy: 'fuel', level: 44, driver: 9, state: 'offline', stops: ['depot', 'azadpur'], endedAgoMin: 400 },
  { reg: 'DL1L XY 2279', model: 'Ashok Leyland Dost', type: 'Mini Truck', energy: 'fuel', level: 31, driver: null, state: 'offline', stops: ['okhla', 'lajpatnagar'], endedAgoMin: 1560 },
  { reg: 'UP16 CZ 7781', model: 'Maruti Super Carry', type: 'Mini Truck', energy: 'fuel', level: 52, driver: null, state: 'offline', stops: ['knowledgepark', 'filmcity'], endedAgoMin: 190 },
  { reg: 'DL1L MH 4410', model: 'Eicher Pro 2059', type: 'Light Truck', energy: 'fuel', level: 27, driver: null, state: 'maintenance', stops: ['azadpur', 'okhla'], endedAgoMin: 330 },
  { reg: 'UP14 SV 9921', model: 'Mahindra Bolero Pickup', type: 'Pickup', energy: 'fuel', level: 40, driver: null, state: 'maintenance', stops: ['rne', 'depot'], endedAgoMin: 1200 },
]

// ------------------------------------------------------------ OSRM routing
const cache = existsSync(CACHE_FILE) ? JSON.parse(readFileSync(CACHE_FILE, 'utf8')) : {}

async function roadRoute(fromKey, toKey) {
  const key = `${fromKey}>${toKey}`
  if (cache[key]) return cache[key]
  const a = PLACES[fromKey]
  const b = PLACES[toKey]
  const url = `https://router.project-osrm.org/route/v1/driving/${a.lng},${a.lat};${b.lng},${b.lat}?overview=full&geometries=geojson`
  console.log('OSRM', key)
  const res = await fetch(url)
  const json = await res.json()
  if (json.code !== 'Ok') throw new Error(`OSRM failed for ${key}: ${json.code}`)
  const r = json.routes[0]
  let tol = 0.00008
  let coords = simplify(r.geometry.coordinates, tol)
  while (coords.length > 90) coords = simplify(r.geometry.coordinates, (tol *= 1.4))
  cache[key] = { distanceKm: r.distance / 1000, coords }
  writeFileSync(CACHE_FILE, JSON.stringify(cache))
  await new Promise((r) => setTimeout(r, 1100)) // be polite to the public server
  return cache[key]
}

// Build a trip's full route with per-point speeds and time offsets.
function buildTrip(route, { overspeed }) {
  const coords = route.coords
  const cum = [0]
  for (let i = 1; i < coords.length; i++) cum.push(cum[i - 1] + haversineKm(coords[i - 1], coords[i]))
  const scale = route.distanceKm / cum[cum.length - 1]
  const dist = cum.map((d) => d * scale)
  const avgTarget = 22 + rand() * 16 // urban NCR speeds
  const speeds = coords.map((_, i) => {
    if (i === 0 || i === coords.length - 1) return round(2 + rand() * 6, 1)
    return round(Math.max(8, avgTarget * (0.6 + rand() * 0.8)), 1)
  })
  const peakIdx = 1 + Math.floor(rand() * (coords.length - 2))
  speeds[peakIdx] = overspeed ? round(84 + rand() * 10, 1) : round(Math.min(avgTarget * 1.7, 68), 1)
  // time offset of each point from segment length / mean segment speed
  const offsets = [0]
  for (let i = 1; i < coords.length; i++) {
    const segKm = dist[i] - dist[i - 1]
    const v = (speeds[i] + speeds[i - 1]) / 2
    offsets.push(offsets[i - 1] + (segKm / v) * 3600)
  }
  return coords.map((c, i) => ({
    lng: round(c[0], 6),
    lat: round(c[1], 6),
    speed: speeds[i],
    offsetS: Math.round(offsets[i]),
    km: dist[i],
  }))
}

// ------------------------------------------------------------------- build
const tripRows = []
const pointRows = []
const vehicleRows = []
const alertRows = []
const GAP_DEFAULT_MIN = 45

for (let vi = 0; vi < VEHICLES.length; vi++) {
  const v = VEHICLES[vi]
  const vehicleId = uuid('vehicle', v.reg)
  const driverId = v.driver === null ? null : DRIVERS[v.driver].id
  const pairs = v.stops.slice(0, -1).map((s, i) => [s, v.stops[i + 1]])
  const trips = []

  for (let ti = 0; ti < pairs.length; ti++) {
    const [from, to] = pairs[ti]
    const route = await roadRoute(from, to)
    const points = buildTrip(route, { overspeed: v.overspeedTrip === ti })
    trips.push({ ti, from, to, points, totalKm: route.distanceKm })
  }

  const isActive = v.state === 'active'
  const SEEN_AGO_S = 25 + vi * 3 // live vehicles ping every few seconds
  let endCursorS // seconds before now at which the next-to-place completed trip ended
  let current // { lat, lng, speed, lastSeenAgoS }

  if (isActive) {
    const live = trips[trips.length - 1]
    // truncate the route at `progress` of its length
    const target = live.totalKm * v.progress
    let n = live.points.findIndex((p) => p.km >= target)
    if (n < 1) n = 1
    const pts = live.points.slice(0, n + 1)
    const last = pts[pts.length - 1]
    live.points = pts
    live.inProgress = true
    live.startedAgoS = last.offsetS + SEEN_AGO_S
    live.coveredKm = last.km
    endCursorS = live.startedAgoS + (v.gapsMin[trips.length - 2] ?? GAP_DEFAULT_MIN) * 60
    current = { lat: last.lat, lng: last.lng, speed: Math.max(18, Math.round(last.speed)), lastSeenAgoS: SEEN_AGO_S }
  } else {
    endCursorS = v.endedAgoMin * 60
  }

  // place completed trips backwards in time
  const completed = trips.filter((t) => !t.inProgress)
  for (let k = completed.length - 1; k >= 0; k--) {
    const t = completed[k]
    const durS = t.points[t.points.length - 1].offsetS
    t.endedAgoS = endCursorS
    t.startedAgoS = endCursorS + durS
    t.coveredKm = t.totalKm
    endCursorS = t.startedAgoS + (v.gapsMin?.[k - 1] ?? GAP_DEFAULT_MIN) * 60
  }

  if (!isActive) {
    const last = completed[completed.length - 1]
    const end = last.points[last.points.length - 1]
    const lastSeenAgoS =
      v.state === 'idle' ? 40 + vi : last.endedAgoS - (v.state === 'maintenance' ? 600 : 300)
    current = { lat: end.lat, lng: end.lng, speed: 0, lastSeenAgoS }
  }

  const ignition = v.state === 'active' || v.state === 'idle'
  vehicleRows.push(
    `(${q(vehicleId)}, ${q(v.reg)}, ${q(v.type)}, ${q(v.model)}, ${q(v.state)}, ${driverId ? q(driverId) : 'null'}, ` +
      `${q(v.energy)}, ${v.level}, ${ignition}, ${current.lat}, ${current.lng}, ${current.speed}, ${ago(current.lastSeenAgoS)})`,
  )

  for (const t of trips) {
    const tripId = uuid('trip', `${v.reg}:${t.ti}`)
    const first = t.points[0]
    const last = t.points[t.points.length - 1]
    const elapsedS = last.offsetS || 1
    const avg = round(t.coveredKm / (elapsedS / 3600), 1)
    const max = Math.max(...t.points.map((p) => p.speed))
    const dest = PLACES[t.to]
    const src = PLACES[t.from]
    t.id = tripId
    tripRows.push(
      `(${q(tripId)}, ${q(vehicleId)}, ${driverId ? q(driverId) : 'null'}, ${q(src.name)}, ${q(dest.name)}, ` +
        `${first.lat}, ${first.lng}, ${t.inProgress ? dest.lat : last.lat}, ${t.inProgress ? dest.lng : last.lng}, ` +
        `${round(t.coveredKm, 2)}, ${Math.max(1, Math.round(elapsedS / 60))}, ${avg}, ${max}, ` +
        `${ago(t.startedAgoS)}, ${t.inProgress ? 'null' : ago(t.endedAgoS)}, ${q(t.inProgress ? 'in_progress' : 'completed')})`,
    )
    t.points.forEach((p, seq) => {
      pointRows.push(`(${q(tripId)}, ${seq}, ${p.lat}, ${p.lng}, ${p.speed}, ${p.offsetS})`)
    })
  }
  v.id = vehicleId
  v.trips = trips
  v.current = current
}

// ------------------------------------------------------------------ alerts
// Alerts are written from the same facts as the vehicles/trips above so the
// data stays consistent (e.g. an offline alert only exists for an offline vehicle).
const byReg = (reg) => VEHICLES.find((v) => v.reg === reg)
const minAgo = (m) => Math.round(m * 60)
const alert = (key, reg, type, severity, status, description, triggeredAgoS, opts = {}) => {
  const v = byReg(reg)
  const id = uuid('alert', key)
  const tripId = opts.tripIdx === undefined ? null : v.trips[opts.tripIdx].id
  alertRows.push(
    `(${q(id)}, ${q(v.id)}, ${tripId ? q(tripId) : 'null'}, ${q(type)}, ${q(severity)}, ${q(status)}, ${q(description)}, ` +
      `${ago(triggeredAgoS)}, ${status === 'resolved' ? ago(opts.resolvedAgoS) : 'null'})`,
  )
}
const tripAt = (reg, idx) => byReg(reg).trips[idx]
const maxSpeedOf = (reg, idx) => Math.round(Math.max(...tripAt(reg, idx).points.map((p) => p.speed)))
const midTripAgo = (reg, idx) => {
  const t = tripAt(reg, idx)
  return t.startedAgoS - Math.round((t.points[t.points.length - 1].offsetS * 0.4))
}

alert('a1', 'UP16 EV 1204', 'low_fuel', 'critical', 'open', 'Battery at 13%. Recharge before dispatching the next trip.', minAgo(9))
alert('a2', 'UP14 FD 1187', 'low_fuel', 'warning', 'open', 'Fuel level at 19% while on an active trip.', minAgo(14))
alert('a3', 'UP14 HT 6642', 'vehicle_offline', 'warning', 'open', 'No telemetry received for 6 hours 35 minutes. Last seen near Azadpur Mandi, Delhi.', minAgo(385))
alert('a4', 'DL1L XY 2279', 'vehicle_offline', 'critical', 'open', 'No telemetry received for over 25 hours. Last seen at Lajpat Nagar, Delhi.', minAgo(1545))
alert('a5', 'UP16 CZ 7781', 'vehicle_offline', 'warning', 'open', 'No telemetry received for 3 hours. Last seen at Film City, Noida.', minAgo(175))
alert('a6', 'DL1L AB 3342', 'overspeed', 'critical', 'open', `Reached ${maxSpeedOf('DL1L AB 3342', 0)} km/h against the 80 km/h limit on the Azadpur to Anand Vihar corridor.`, midTripAgo('DL1L AB 3342', 0), { tripIdx: 0 })
alert('a7', 'UP16 BN 5560', 'unusual_idle', 'warning', 'open', 'Idling with ignition on for 52 minutes at Sector 62, Noida.', minAgo(22))
alert('a8', 'UP14 KM 3308', 'unusual_idle', 'info', 'resolved', 'Idling with ignition on for 35 minutes near Connaught Place. Vehicle resumed after driver contact.', minAgo(1300), { resolvedAgoS: minAgo(1265) })
alert('a9', 'UP14 CX 7730', 'overspeed', 'warning', 'resolved', `Reached ${maxSpeedOf('UP14 CX 7730', 0)} km/h against the 80 km/h limit on the Raj Nagar Extension to Indirapuram corridor.`, midTripAgo('UP14 CX 7730', 0), { tripIdx: 0, resolvedAgoS: midTripAgo('UP14 CX 7730', 0) - minAgo(25) })
alert('a10', 'UP16 AT 2095', 'low_fuel', 'warning', 'resolved', 'Battery at 22%. Charged at Sector 142 depot.', minAgo(2900), { resolvedAgoS: minAgo(2780) })
alert('a11', 'UP14 GT 4821', 'overspeed', 'warning', 'resolved', 'Reached 86 km/h against the 80 km/h limit near Noida Expressway.', minAgo(3200), { resolvedAgoS: minAgo(3150) })

// -------------------------------------------------------------------- SQL
const sql = `-- FleetOps seed data. GENERATED by scripts/generate-seed.mjs. Do not edit by hand.
--
-- Safe to re-run: every row has a deterministic UUID and is upserted, so a
-- second run refreshes the data (and shifts all timestamps so the demo fleet
-- looks live again) instead of creating duplicates.
--
-- Run in the Supabase SQL editor AFTER schema.sql.

begin;

-- Drivers -------------------------------------------------------------
insert into drivers (id, full_name, phone, license_number) values
${DRIVERS.map((d) => `(${q(d.id)}, ${q(d.name)}, ${q(d.phone)}, ${q(d.licence)})`).join(',\n')}
on conflict (id) do update set
  full_name = excluded.full_name, phone = excluded.phone, license_number = excluded.license_number;

-- Vehicles ------------------------------------------------------------
insert into vehicles (id, registration_number, vehicle_type, make_model, status, driver_id,
  energy_type, energy_level, ignition_on, latitude, longitude, speed_kmph, last_seen_at) values
${vehicleRows.join(',\n')}
on conflict (id) do update set
  registration_number = excluded.registration_number, vehicle_type = excluded.vehicle_type,
  make_model = excluded.make_model, status = excluded.status, driver_id = excluded.driver_id,
  energy_type = excluded.energy_type, energy_level = excluded.energy_level,
  ignition_on = excluded.ignition_on, latitude = excluded.latitude, longitude = excluded.longitude,
  speed_kmph = excluded.speed_kmph, last_seen_at = excluded.last_seen_at;

-- Trips ---------------------------------------------------------------
-- In-progress trips store distance/duration/speeds covered so far.
insert into trips (id, vehicle_id, driver_id, start_location, end_location,
  start_lat, start_lng, end_lat, end_lng, distance_km, duration_min,
  avg_speed_kmph, max_speed_kmph, started_at, ended_at, status) values
${tripRows.join(',\n')}
on conflict (id) do update set
  vehicle_id = excluded.vehicle_id, driver_id = excluded.driver_id,
  start_location = excluded.start_location, end_location = excluded.end_location,
  start_lat = excluded.start_lat, start_lng = excluded.start_lng,
  end_lat = excluded.end_lat, end_lng = excluded.end_lng,
  distance_km = excluded.distance_km, duration_min = excluded.duration_min,
  avg_speed_kmph = excluded.avg_speed_kmph, max_speed_kmph = excluded.max_speed_kmph,
  started_at = excluded.started_at, ended_at = excluded.ended_at, status = excluded.status;

-- Trip route points ---------------------------------------------------
-- Road geometry from OSRM (OpenStreetMap data), simplified. offset_s is the
-- time since trip start; recorded_at is derived from the trip's started_at.
insert into trip_route_points (trip_id, seq, latitude, longitude, speed_kmph, recorded_at)
select p.trip_id::uuid, p.seq, p.lat, p.lng, p.spd, t.started_at + p.offset_s * interval '1 second'
from (values
${pointRows.join(',\n')}
) as p(trip_id, seq, lat, lng, spd, offset_s)
join trips t on t.id = p.trip_id::uuid
on conflict (trip_id, seq) do update set
  latitude = excluded.latitude, longitude = excluded.longitude,
  speed_kmph = excluded.speed_kmph, recorded_at = excluded.recorded_at;

-- Alerts --------------------------------------------------------------
insert into alerts (id, vehicle_id, trip_id, type, severity, status, description, triggered_at, resolved_at) values
${alertRows.join(',\n')}
on conflict (id) do update set
  vehicle_id = excluded.vehicle_id, trip_id = excluded.trip_id, type = excluded.type,
  severity = excluded.severity, status = excluded.status, description = excluded.description,
  triggered_at = excluded.triggered_at, resolved_at = excluded.resolved_at;

commit;
`
writeFileSync(OUT_FILE, sql)
console.log(
  `Wrote ${OUT_FILE}: ${DRIVERS.length} drivers, ${vehicleRows.length} vehicles, ${tripRows.length} trips, ${pointRows.length} route points, ${alertRows.length} alerts`,
)
