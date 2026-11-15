import { useState } from 'react'
import { FleetMap } from '../components/map/FleetMap'
import { TripDetail } from '../components/trips/TripDetail'
import { TripsTable } from '../components/trips/TripsTable'
import { Card } from '../components/ui/Card'
import { PageHeader } from '../components/ui/PageHeader'
import { SearchInput } from '../components/ui/SearchInput'
import { EmptyState, ErrorState, Loading } from '../components/ui/States'
import { useTrips, useTripRoute, useVehicles } from '../hooks/useFleetData'
import type { TripStatus } from '../types/database'

export function TripsPage() {
  const tripsQ = useTrips()
  const vehiclesQ = useVehicles()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<TripStatus | 'all'>('all')
  const [pickedId, setPickedId] = useState<string | null>(null)

  const needle = search.trim().toLowerCase()
  const filtered = (tripsQ.data ?? []).filter(
    (t) =>
      (status === 'all' || t.status === status) &&
      (!needle ||
        `${t.vehicle?.registration_number} ${t.start_location} ${t.end_location} ${t.driver?.full_name ?? ''}`
          .toLowerCase()
          .includes(needle)),
  )
  // Default to the newest trip so the map is never empty. If the picked trip is
  // filtered out, fall back to the first visible one.
  const selected = filtered.find((t) => t.id === pickedId) ?? filtered[0] ?? null
  const routeQ = useTripRoute(selected?.id ?? null)
  const vehicle = vehiclesQ.data?.find((v) => v.id === selected?.vehicle_id)

  return (
    <>
      <PageHeader title="Trip History" subtitle="Select a trip to inspect its route on the map" />
      {tripsQ.loading && <Loading label="Loading trips…" />}
      {tripsQ.error && <ErrorState message={tripsQ.error} onRetry={tripsQ.reload} />}
      {tripsQ.data && (
        <div className="grid gap-4 grid-cols-[minmax(0,1fr)] xl:grid-cols-[minmax(0,1fr)_340px]">
          <Card flush className="order-2 xl:order-1">
            <div className="flex flex-wrap items-center gap-3 border-b p-3">
              <SearchInput value={search} onChange={setSearch} placeholder="Search vehicle, place or driver" />
              <select
                className="input w-auto"
                value={status}
                onChange={(e) => setStatus(e.target.value as TripStatus | 'all')}
                aria-label="Filter by trip status"
              >
                <option value="all">All statuses</option>
                <option value="in_progress">In progress</option>
                <option value="completed">Completed</option>
              </select>
              <span className="ml-auto text-xs text-subtle">{filtered.length} trips</span>
            </div>
            {filtered.length === 0 ? (
              <EmptyState title="No trips match" hint="Adjust the search or status filter." />
            ) : (
              <TripsTable trips={filtered} selectedId={selected?.id} onSelect={(t) => setPickedId(t.id)} />
            )}
          </Card>

          <div className="order-1 space-y-4 xl:sticky xl:top-0 xl:order-2 xl:self-start">
            <Card flush>
              <div className="relative isolate h-72 overflow-hidden rounded-lg">
                <FleetMap
                  vehicles={vehicle ? [vehicle] : []}
                  selectedVehicleId={null}
                  trip={selected}
                  route={routeQ.data}
                />
              </div>
            </Card>
            {selected && (
              <Card title="Trip details">
                <TripDetail trip={selected} route={routeQ.data} routeLoading={routeQ.loading} routeError={routeQ.error} />
              </Card>
            )}
          </div>
        </div>
      )}
    </>
  )
}
