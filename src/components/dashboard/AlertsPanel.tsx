import { AlertCircle, AlertTriangle, Info } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Alert } from '../../types/database'
import { formatRelative } from '../../utils/format'
import { ALERT_TYPE_LABEL, SEVERITY_META } from '../../utils/status'

const ICON = { critical: AlertCircle, warning: AlertTriangle, info: Info }

// Compact list of alerts (used on the dashboard and vehicle page).
export function AlertsList({ alerts, limit }: { alerts: Alert[]; limit?: number }) {
  const shown = limit ? alerts.slice(0, limit) : alerts
  return (
    <ul className="divide-y">
      {shown.map((a) => {
        const Icon = ICON[a.severity]
        return (
          <li key={a.id}>
            <Link to={`/vehicles/${a.vehicle_id}`} className="flex gap-3 px-4 py-2.5 transition-colors hover:bg-raised">
              <Icon className="mt-0.5 h-4 w-4 shrink-0" style={{ color: SEVERITY_META[a.severity].color }} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium">{ALERT_TYPE_LABEL[a.type]}</span>
                  <span className="shrink-0 text-xs text-subtle">{formatRelative(a.triggered_at)}</span>
                </div>
                <div className="font-mono text-xs text-muted">{a.vehicle?.registration_number}</div>
                <p className="mt-0.5 line-clamp-2 text-xs text-muted">{a.description}</p>
              </div>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
