import { AlertTriangle, CheckCircle2, Navigation } from 'lucide-react'
import { Link } from 'react-router-dom'
import { formatRelative } from '../../utils/format'
import type { ActivityEvent } from '../../utils/activity'

const ICON = { start: Navigation, end: CheckCircle2, alert: AlertTriangle }
const COLOR = { start: '#60a5fa', end: '#34d399', alert: '#fbbf24' }

export function ActivityFeed({ events }: { events: ActivityEvent[] }) {
  return (
    <ul className="divide-y">
      {events.map((e) => {
        const Icon = ICON[e.kind]
        return (
          <li key={e.id}>
            <Link to={`/vehicles/${e.vehicleId}`} className="flex gap-3 px-4 py-2.5 transition-colors hover:bg-raised">
              <Icon className="mt-0.5 h-4 w-4 shrink-0" style={{ color: COLOR[e.kind] }} />
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm">
                  <span className="font-mono text-xs font-medium">{e.reg}</span> <span className="text-muted">{e.text}</span>
                </div>
                <div className="text-xs text-subtle">{formatRelative(e.at)}</div>
              </div>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
