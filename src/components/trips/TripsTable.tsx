import type { Trip } from '../../types/database'
import { formatDate, formatDuration, formatKm, formatSpeed, formatTime } from '../../utils/format'
import { TripStatusBadge } from '../ui/Badges'

interface Props {
  trips: Trip[]
  selectedId?: string | null
  onSelect?: (trip: Trip) => void
  showVehicle?: boolean
  /** Compact = fewer columns (dashboard). */
  compact?: boolean
}

export function TripsTable({ trips, selectedId, onSelect, showVehicle = true, compact }: Props) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[600px]">
        <thead className="border-b">
          <tr>
            {showVehicle && <th className="th">Vehicle</th>}
            <th className="th">Route</th>
            <th className="th text-right">Distance</th>
            <th className="th text-right">Duration</th>
            {!compact && <th className="th text-right">Avg speed</th>}
            {!compact && <th className="th text-right">Max speed</th>}
            <th className="th">Started</th>
            <th className="th">Status</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {trips.map((t) => {
            const selected = t.id === selectedId
            return (
              <tr
                key={t.id}
                onClick={() => onSelect?.(t)}
                onKeyDown={(e) => e.key === 'Enter' && onSelect?.(t)}
                tabIndex={onSelect ? 0 : undefined}
                aria-selected={onSelect ? selected : undefined}
                className={`transition-colors ${onSelect ? 'cursor-pointer focus-visible:bg-raised focus-visible:outline-none' : ''} ${
                  selected ? 'bg-accent-soft' : 'hover:bg-raised'
                }`}
              >
                {showVehicle && <td className="td whitespace-nowrap font-mono text-xs font-medium">{t.vehicle?.registration_number ?? '—'}</td>}
                <td className="td" title={`${t.start_location} → ${t.end_location}`}>
                  <div className="flex items-center gap-1.5">
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-status-active" />
                    <span className="max-w-[120px] truncate">{t.start_location.split(',')[0]}</span>
                  </div>
                  <div className="mt-0.5 flex items-center gap-1.5 text-muted">
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-severity-critical" />
                    <span className="max-w-[120px] truncate">{t.end_location.split(',')[0]}</span>
                  </div>
                </td>
                <td className="td text-right tabular-nums">{formatKm(t.distance_km)}</td>
                <td className="td text-right tabular-nums">{formatDuration(t.duration_min)}</td>
                {!compact && <td className="td text-right tabular-nums">{formatSpeed(t.avg_speed_kmph)}</td>}
                {!compact && (
                  <td className={`td text-right tabular-nums ${t.max_speed_kmph > 80 ? 'text-severity-critical' : ''}`}>
                    {formatSpeed(t.max_speed_kmph)}
                  </td>
                )}
                <td className="td whitespace-nowrap">
                  <div>{formatDate(t.started_at)}</div>
                  <div className="text-xs text-subtle">{formatTime(t.started_at)}</div>
                </td>
                <td className="td">
                  <TripStatusBadge status={t.status} />
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
