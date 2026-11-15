import { Activity, AlertTriangle, CarFront, PauseCircle, RefreshCw } from 'lucide-react'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ActivityFeed } from '../components/dashboard/ActivityFeed'
import { AlertsList } from '../components/dashboard/AlertsPanel'
import { StatusSummary } from '../components/dashboard/StatusSummary'
import { FleetMap } from '../components/map/FleetMap'
import { TripsTable } from '../components/trips/TripsTable'
import { Card } from '../components/ui/Card'
import { KpiCard } from '../components/ui/KpiCard'
import { PageHeader } from '../components/ui/PageHeader'
import { EmptyState, ErrorState, Loading } from '../components/ui/States'
import { VehicleInfoPanel } from '../components/vehicles/VehicleInfoPanel'
import { useAlerts, useTrips, useTripRoute, useVehicles } from '../hooks/useFleetData'
import { buildActivity } from '../utils/activity'
import { SEVERITY_META } from '../utils/status'

export function DashboardPage() {
  const vehiclesQ = useVehicles()
  const tripsQ = useTrips()
  const alertsQ = useAlerts()

  // Selected vehicle lives in the URL (?vehicle=) so it is linkable from other pages.
  const [params, setParams] = useSearchParams()
  const selectedId = params.get('vehicle')
  // A trip pick is only valid for the vehicle it was picked under.
  const [tripPick, setTripPick] = useState<{ vehicleId: string; tripId: string } | null>(null)
  const tripId = tripPick && tripPick.vehicleId === selectedId ? tripPick.tripId : null
  const routeQ = useTripRoute(tripId)

  const error = vehiclesQ.error ?? tripsQ.error ?? alertsQ.error
  const reload = () => {
    vehiclesQ.reload()
    tripsQ.reload()
    alertsQ.reload()
  }
  const header = (
    <PageHeader
      title="Fleet Overview"
      subtitle="Live status of every vehicle in the Delhi NCR fleet"
      actions={
        <button className="btn-secondary" onClick={reload}>
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh
        </button>
      }
    />
  )

  if (error) {
    return (
      <>
        {header}
        <ErrorState message={error} onRetry={reload} />
      </>
    )
  }
  if (!vehiclesQ.data || !tripsQ.data || !alertsQ.data) {
    return (
      <>
        {header}
        <Loading label="Loading fleet…" />
      </>
    )
  }

  const vehicles = vehiclesQ.data
  const trips = tripsQ.data
  const openAlerts = alertsQ.data
    .filter((a) => a.status === 'open')
    .sort((a, b) => SEVERITY_META[a.severity].rank - SEVERITY_META[b.severity].rank || +new Date(b.triggered_at) - +new Date(a.triggered_at))

  // KPIs are computed from database rows, never hardcoded.
  const count = (s: string) => vehicles.filter((v) => v.status === s).length
  const needAttention = new Set(openAlerts.map((a) => a.vehicle_id)).size

  const selected = vehicles.find((v) => v.id === selectedId)
  const selectedTrips = trips.filter((t) => t.vehicle_id === selectedId)
  const selectedTrip = selectedTrips.find((t) => t.id === tripId) ?? null

  const selectVehicle = (id: string | null) => setParams(id ? { vehicle: id } : {}, { replace: true })

  return (
    <>
      {header}
      <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Total vehicles" value={vehicles.length} hint={`${count('offline')} offline · ${count('maintenance')} in maintenance`} icon={CarFront} />
        <KpiCard label="Active" value={count('active')} hint="On a trip right now" icon={Activity} color="#34d399" />
        <KpiCard label="Idle" value={count('idle')} hint="Ignition on, stationary" icon={PauseCircle} color="#fbbf24" />
        <KpiCard label="Need attention" value={needAttention} hint={`${openAlerts.length} open alerts`} icon={AlertTriangle} color="#f87171" />
      </div>

      <div className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-4 xl:grid-cols-3">
        <Card
          title="Fleet map"
          className="xl:col-span-2"
          flush
          action={<span className="text-xs text-subtle">{vehicles.length} vehicles · click a marker to inspect</span>}
        >
          <div className="relative isolate h-[420px] overflow-hidden rounded-b-lg sm:h-[540px]">
            <FleetMap
              vehicles={vehicles}
              selectedVehicleId={selectedId}
              onSelectVehicle={selectVehicle}
              trip={selectedTrip}
              rightInset={selected && window.innerWidth >= 640 ? 296 : 0}
              route={tripId ? routeQ.data : undefined}
            />
            {selected && (
              <div className="absolute inset-x-3 bottom-3 z-[1000] max-h-[70%] sm:inset-x-auto sm:inset-y-3 sm:right-3 sm:max-h-none sm:w-72">
                <VehicleInfoPanel
                  vehicle={selected}
                  trips={selectedTrips}
                  selectedTripId={tripId}
                  onSelectTrip={(id) => setTripPick({ vehicleId: selected.id, tripId: id })}
                  onClose={() => selectVehicle(null)}
                />
              </div>
            )}
            {routeQ.error && (
              <div className="absolute left-3 top-3 z-[1000] rounded border border-severity-critical/40 bg-panel px-3 py-1.5 text-xs text-severity-critical">
                Route failed to load: {routeQ.error}
              </div>
            )}
          </div>
        </Card>

        {/* Right column: on xl it is exactly as tall as the map card, and the alerts list fills the space. */}
        <div className="relative">
          <div className="flex flex-col gap-4 xl:absolute xl:inset-0">
            <Card title="Vehicle status">
              <StatusSummary vehicles={vehicles} />
            </Card>
            <Card
              title="Active alerts"
              flush
              className="flex min-h-0 flex-1 flex-col"
              bodyClassName="min-h-0 max-h-80 flex-1 overflow-y-auto xl:max-h-none"
              action={
                <Link to="/alerts" className="text-xs text-accent-hover hover:underline">
                  View all
                </Link>
              }
            >
              {openAlerts.length === 0 ? (
                <EmptyState title="No open alerts" hint="Everything is running normally." />
              ) : (
                <AlertsList alerts={openAlerts} />
              )}
            </Card>
          </div>
        </div>

        <Card
          title="Recent trips"
          className="xl:col-span-2"
          flush
          action={
            <Link to="/trips" className="text-xs text-accent-hover hover:underline">
              Trip history
            </Link>
          }
        >
          {trips.length === 0 ? <EmptyState title="No trips yet" /> : <TripsTable trips={trips.slice(0, 6)} compact />}
        </Card>

        <div className="relative">
          <Card
            title="Recent fleet activity"
            flush
            className="flex flex-col xl:absolute xl:inset-0"
            bodyClassName="min-h-0 max-h-80 flex-1 overflow-y-auto xl:max-h-none"
          >
            <ActivityFeed events={buildActivity(trips, alertsQ.data).slice(0, 12)} />
          </Card>
        </div>
      </div>
    </>
  )
}
