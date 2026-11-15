import { ArrowLeft } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { AlertsList } from '../components/dashboard/AlertsPanel'
import { FleetMap } from '../components/map/FleetMap'
import { TripDetail } from '../components/trips/TripDetail'
import { TripsTable } from '../components/trips/TripsTable'
import { StatusBadge } from '../components/ui/Badges'
import { Card } from '../components/ui/Card'
import { EnergyBar } from '../components/ui/EnergyBar'
import { EmptyState, ErrorState, Loading } from '../components/ui/States'
import { useAlerts, useTrips, useTripRoute, useVehicles } from '../hooks/useFleetData'
import { formatCoords, formatRelative, formatSpeed } from '../utils/format'

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-subtle">{label}</dt>
      <dd className="mt-0.5 text-sm">{children}</dd>
    </div>
  )
}

export function VehicleDetailsPage() {
  const { vehicleId } = useParams()
  // The fleet is small, so we reuse the list query rather than adding a second endpoint.
  const vehiclesQ = useVehicles()
  const tripsQ = useTrips()
  const alertsQ = useAlerts()
  const [pickedTripId, setPickedTripId] = useState<string | null>(null)

  const vehicle = vehiclesQ.data?.find((v) => v.id === vehicleId)
  const trips = (tripsQ.data ?? []).filter((t) => t.vehicle_id === vehicleId)
  // Default to the live trip, else the most recent one, so the route shows immediately.
  const selectedTrip =
    trips.find((t) => t.id === pickedTripId) ?? trips.find((t) => t.status === 'in_progress') ?? trips[0] ?? null
  const routeQ = useTripRoute(selectedTrip?.id ?? null)
  const alerts = (alertsQ.data ?? []).filter((a) => a.vehicle_id === vehicleId)

  const error = vehiclesQ.error ?? tripsQ.error ?? alertsQ.error
  const back = (
    <Link to="/vehicles" className="mb-3 inline-flex items-center gap-1.5 text-sm text-muted hover:text-fg">
      <ArrowLeft className="h-3.5 w-3.5" /> All vehicles
    </Link>
  )

  if (error) {
    return (
      <>
        {back}
        <ErrorState message={error} onRetry={() => { vehiclesQ.reload(); tripsQ.reload(); alertsQ.reload() }} />
      </>
    )
  }
  if (!vehiclesQ.data || !tripsQ.data || !alertsQ.data) {
    return (
      <>
        {back}
        <Loading label="Loading vehicle…" />
      </>
    )
  }
  if (!vehicle) {
    return (
      <>
        {back}
        <EmptyState title="Vehicle not found" hint="It may have been removed, or the link is wrong." />
      </>
    )
  }

  const openAlerts = alerts.filter((a) => a.status === 'open')

  return (
    <>
      {back}
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <h1 className="font-mono text-lg font-semibold tracking-tight">{vehicle.registration_number}</h1>
        <StatusBadge status={vehicle.status} />
        <span className="text-sm text-muted">{vehicle.make_model} · {vehicle.vehicle_type}</span>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 xl:grid-cols-3">
        <Card flush className="self-start xl:col-span-2">
          <div className="relative isolate h-[360px] overflow-hidden rounded-lg sm:h-[440px]">
            <FleetMap
              vehicles={[vehicle]}
              selectedVehicleId={vehicle.id}
              trip={selectedTrip}
              route={routeQ.data}
            />
          </div>
        </Card>

        <div className="space-y-4">
          <Card title="Vehicle">
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
              <Field label="Driver">{vehicle.driver?.full_name ?? <span className="text-subtle">Unassigned</span>}</Field>
              <Field label="Driver phone">{vehicle.driver?.phone ?? '—'}</Field>
              <Field label={vehicle.energy_type === 'battery' ? 'Battery' : 'Fuel'}>
                <EnergyBar level={vehicle.energy_level} type={vehicle.energy_type} />
              </Field>
              <Field label="Ignition">{vehicle.ignition_on ? 'On' : 'Off'}</Field>
              <Field label="Current speed">{formatSpeed(vehicle.speed_kmph)}</Field>
              <Field label="Last seen">{formatRelative(vehicle.last_seen_at)}</Field>
              <Field label="Position"><span className="font-mono text-xs">{formatCoords(vehicle.latitude, vehicle.longitude)}</span></Field>
              <Field label="Open alerts">{openAlerts.length}</Field>
            </dl>
          </Card>
          {selectedTrip && (
            <Card title="Selected trip">
              <TripDetail trip={selectedTrip} route={routeQ.data} routeLoading={routeQ.loading} routeError={routeQ.error} />
            </Card>
          )}
        </div>

        <Card title={`Trips (${trips.length})`} flush className="self-start xl:col-span-2">
          {trips.length === 0 ? (
            <EmptyState title="No trips recorded" />
          ) : (
            <TripsTable trips={trips} selectedId={selectedTrip?.id} onSelect={(t) => setPickedTripId(t.id)} showVehicle={false} />
          )}
        </Card>

        <Card title={`Alerts (${alerts.length})`} flush className="self-start">
          {alerts.length === 0 ? <EmptyState title="No alerts for this vehicle" /> : <AlertsList alerts={alerts} />}
        </Card>
      </div>
    </>
  )
}
