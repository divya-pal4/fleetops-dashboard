import type { AlertSeverity, TripStatus, VehicleStatus } from '../../types/database'
import { StatusIcon } from './StatusIcon'
import { SEVERITY_META, STATUS_META } from '../../utils/status'

function Pill({ color, icon, children }: { color: string; icon?: React.ReactNode; children: React.ReactNode }) {
  return (
    <span
      className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2 py-0.5 text-xs font-medium"
      style={{ color, borderColor: `${color}40`, backgroundColor: `${color}14` }}
    >
      {icon ?? <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: color }} />}
      {children}
    </span>
  )
}

export const StatusBadge = ({ status }: { status: VehicleStatus }) => (
  <Pill color={STATUS_META[status].color} icon={<StatusIcon status={status} size={12} />}>{STATUS_META[status].label}</Pill>
)

export const SeverityBadge = ({ severity }: { severity: AlertSeverity }) => (
  <Pill color={SEVERITY_META[severity].color}>{SEVERITY_META[severity].label}</Pill>
)

const TRIP_META: Record<TripStatus, { label: string; color: string }> = {
  in_progress: { label: 'In progress', color: '#3b82f6' },
  completed: { label: 'Completed', color: '#94a0b8' },
  cancelled: { label: 'Cancelled', color: '#f87171' },
}
export const TripStatusBadge = ({ status }: { status: TripStatus }) => (
  <Pill color={TRIP_META[status].color}>{TRIP_META[status].label}</Pill>
)
