import type { LucideIcon } from 'lucide-react'

interface KpiCardProps {
  label: string
  value: number | string
  hint?: string
  icon: LucideIcon
  color?: string
}

// Label -> value -> hint. No trend arrows: the app has no historical series to back them.
export function KpiCard({ label, value, hint, icon: Icon, color = '#60a5fa' }: KpiCardProps) {
  return (
    <div className="flex items-start justify-between gap-3 rounded-lg border bg-panel px-4 py-3.5">
      <div className="min-w-0">
        <div className="text-xs font-medium text-muted">{label}</div>
        <div className="mt-1 text-3xl font-semibold leading-none tabular-nums tracking-tight">{value}</div>
        {hint && <div className="mt-2 truncate text-xs text-subtle">{hint}</div>}
      </div>
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded border bg-raised">
        <Icon className="h-4 w-4" style={{ color }} aria-hidden="true" />
      </span>
    </div>
  )
}
