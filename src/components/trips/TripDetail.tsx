import { lazy, Suspense } from 'react'
import type { RoutePoint, Trip } from '../../types/database'
import { formatDateTime, formatDuration, formatKm, formatSpeed } from '../../utils/format'
import { TripStatusBadge } from '../ui/Badges'
import { ErrorState, Loading } from '../ui/States'
// Recharts is heavy; load it only when a trip is actually inspected.
const SpeedChart = lazy(() => import('./SpeedChart').then((m) => ({ default: m.SpeedChart })))

interface Props {
  trip: Trip
  route: RoutePoint[] | undefined
  routeLoading: boolean
  routeError: string | null
}

function Stat({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
  return (
    <div className="rounded border bg-raised/60 px-3 py-2">
      <div className="text-xs text-subtle">{label}</div>
      <div className={`text-sm font-semibold tabular-nums ${warn ? 'text-severity-critical' : ''}`}>{value}</div>
    </div>
  )
}

export function TripDetail({ trip, route, routeLoading, routeError }: Props) {
  const live = trip.status === 'in_progress'
  return (
    <div className="space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-sm font-semibold">
            <span className="font-mono">{trip.vehicle?.registration_number}</span>
            <span className="font-normal text-muted"> · {trip.driver?.full_name ?? 'No driver recorded'}</span>
          </div>
          <div className="mt-1 text-xs text-muted">
            <span className="text-status-active">A</span> {trip.start_location}
          </div>
          <div className="text-xs text-muted">
            <span className="text-severity-critical">B</span> {trip.end_location}
            {live && ' (destination)'}
          </div>
        </div>
        <TripStatusBadge status={trip.status} />
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Stat label={live ? 'Distance so far' : 'Distance'} value={formatKm(trip.distance_km)} />
        <Stat label={live ? 'Elapsed' : 'Duration'} value={formatDuration(trip.duration_min)} />
        <Stat label="Average speed" value={formatSpeed(trip.avg_speed_kmph)} />
        <Stat label="Max speed" value={formatSpeed(trip.max_speed_kmph)} warn={trip.max_speed_kmph > 80} />
        <Stat label="Started" value={formatDateTime(trip.started_at)} />
        <Stat label="Ended" value={live ? 'In progress' : formatDateTime(trip.ended_at)} />
      </div>

      <div>
        <h3 className="mb-1 text-xs font-medium uppercase tracking-wide text-subtle">Speed profile</h3>
        {routeLoading && <Loading label="Loading route…" />}
        {routeError && <ErrorState message={routeError} />}
        {route && route.length > 1 && (
          <Suspense fallback={<Loading label="Loading chart…" />}>
            <SpeedChart route={route} startedAt={trip.started_at} />
          </Suspense>
        )}
        {route && route.length <= 1 && !routeLoading && <p className="py-4 text-xs text-muted">No route points recorded for this trip.</p>}
      </div>
    </div>
  )
}
