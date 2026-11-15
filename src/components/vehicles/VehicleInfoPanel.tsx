import { ArrowUpRight, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Trip, Vehicle } from '../../types/database'
import { formatCoords, formatDateTime, formatKm, formatRelative, formatSpeed } from '../../utils/format'
import { StatusBadge } from '../ui/Badges'
import { EnergyBar } from '../ui/EnergyBar'

interface Props {
  vehicle: Vehicle
  /** This vehicle's trips, newest first. Selecting one draws its route. */
  trips: Trip[]
  selectedTripId: string | null
  onSelectTrip: (tripId: string) => void
  onClose: () => void
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 py-1.5">
      <dt className="text-xs text-subtle">{label}</dt>
      <dd className="text-right text-sm">{children}</dd>
    </div>
  )
}

export function VehicleInfoPanel({ vehicle: v, trips, selectedTripId, onSelectTrip, onClose }: Props) {
  return (
    <div className="flex max-h-full flex-col overflow-hidden rounded-lg border bg-panel shadow-xl shadow-black/40">
      <div className="flex items-start justify-between gap-2 border-b p-3">
        <div className="min-w-0">
          <div className="font-mono text-sm font-semibold">{v.registration_number}</div>
          <div className="mt-0.5 truncate text-xs text-muted">
            {v.make_model ?? v.vehicle_type} · {v.vehicle_type}
          </div>
        </div>
        <div className="flex items-center gap-1">
          <StatusBadge status={v.status} />
          <button className="btn-ghost h-7 w-7 p-0" onClick={onClose} aria-label="Close vehicle panel">
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-3">
        <dl className="divide-y">
          <Row label="Driver">{v.driver?.full_name ?? <span className="text-subtle">Unassigned</span>}</Row>
          <Row label={v.energy_type === 'battery' ? 'Battery' : 'Fuel'}>
            <EnergyBar level={v.energy_level} type={v.energy_type} />
          </Row>
          <Row label="Ignition">{v.ignition_on ? 'On' : 'Off'}</Row>
          <Row label="Speed">{formatSpeed(v.speed_kmph)}</Row>
          <Row label="Last seen">{formatRelative(v.last_seen_at)}</Row>
          <Row label="Position">
            <span className="font-mono text-xs">{formatCoords(v.latitude, v.longitude)}</span>
          </Row>
        </dl>

        <h3 className="mb-1.5 mt-3 text-xs font-medium uppercase tracking-wide text-subtle">Recent trips</h3>
        {trips.length === 0 ? (
          <p className="text-xs text-muted">No trips recorded.</p>
        ) : (
          <ul className="space-y-1">
            {trips.slice(0, 4).map((t) => (
              <li key={t.id}>
                <button
                  onClick={() => onSelectTrip(t.id)}
                  className={`w-full rounded border px-2 py-1.5 text-left transition-colors ${
                    t.id === selectedTripId ? 'border-accent bg-accent-soft' : 'hover:bg-raised'
                  }`}
                >
                  <div className="truncate text-xs">
                    {t.start_location.split(',')[0]} → {t.end_location.split(',')[0]}
                  </div>
                  <div className="text-xs text-subtle">
                    {formatDateTime(t.started_at)} · {formatKm(t.distance_km)}
                    {t.status === 'in_progress' && <span className="text-accent-hover"> · live</span>}
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="border-t p-3">
        <Link to={`/vehicles/${v.id}`} className="btn-secondary w-full">
          View full details
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  )
}
