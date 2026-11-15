import type { Vehicle } from '../../types/database'
import { StatusIcon } from '../ui/StatusIcon'
import { STATUS_META, STATUS_ORDER } from '../../utils/status'

// Segmented bar + legend. Counts come from the vehicles array (i.e. the database).
export function StatusSummary({ vehicles }: { vehicles: Vehicle[] }) {
  const total = vehicles.length
  const counts = STATUS_ORDER.map((s) => ({ status: s, count: vehicles.filter((v) => v.status === s).length }))
  return (
    <div>
      <div className="flex h-2 overflow-hidden rounded-full bg-raised">
        {counts.map(({ status, count }) => (
          <div
            key={status}
            style={{ width: `${total ? (count / total) * 100 : 0}%`, backgroundColor: STATUS_META[status].color }}
            title={`${STATUS_META[status].label}: ${count}`}
          />
        ))}
      </div>
      <ul className="mt-3 grid grid-cols-2 gap-x-6 gap-y-2">
        {counts.map(({ status, count }) => (
          <li key={status} className="flex items-center justify-between text-sm">
            <span className="flex items-center gap-2 text-muted">
              <StatusIcon status={status} size={14} />
              {STATUS_META[status].label}
            </span>
            <span className="font-medium tabular-nums">{count}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
