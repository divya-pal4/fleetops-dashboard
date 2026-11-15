import { Link } from 'react-router-dom'
import { useState } from 'react'
import { Card } from '../components/ui/Card'
import { SeverityBadge } from '../components/ui/Badges'
import { PageHeader } from '../components/ui/PageHeader'
import { EmptyState, ErrorState, Loading } from '../components/ui/States'
import { useAlerts } from '../hooks/useFleetData'
import { setAlertStatus } from '../services/alerts'
import type { Alert, AlertSeverity, AlertStatus } from '../types/database'
import { formatDateTime, formatRelative } from '../utils/format'
import { ALERT_TYPE_LABEL, SEVERITY_META } from '../utils/status'

export function AlertsPage() {
  const { data: alerts, error, loading, reload } = useAlerts()
  const [status, setStatus] = useState<AlertStatus>('open')
  const [severity, setSeverity] = useState<AlertSeverity | 'all'>('all')
  const [busyId, setBusyId] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  const toggle = async (a: Alert) => {
    setBusyId(a.id)
    setActionError(null)
    try {
      await setAlertStatus(a.id, a.status === 'open' ? 'resolved' : 'open')
      reload()
    } catch (e) {
      setActionError(e instanceof Error ? e.message : 'Could not update alert')
    } finally {
      setBusyId(null)
    }
  }

  const filtered = (alerts ?? [])
    .filter((a) => a.status === status && (severity === 'all' || a.severity === severity))
    .sort((a, b) => SEVERITY_META[a.severity].rank - SEVERITY_META[b.severity].rank || +new Date(b.triggered_at) - +new Date(a.triggered_at))
  const countOf = (s: AlertStatus) => (alerts ?? []).filter((a) => a.status === s).length

  return (
    <>
      <PageHeader title="Alerts" subtitle="Low fuel, offline, overspeed and idle alerts across the fleet" />
      <Card flush>
        <div className="flex flex-wrap items-center gap-3 border-b p-3">
          <div className="flex gap-1.5" role="group" aria-label="Alert status">
            {(['open', 'resolved'] as const).map((s) => (
              <button
                key={s}
                onClick={() => setStatus(s)}
                aria-pressed={status === s}
                className={`h-8 rounded border px-2.5 text-xs font-medium capitalize transition-colors ${
                  status === s ? 'border-accent bg-accent-soft text-accent-hover' : 'text-muted hover:bg-raised hover:text-fg'
                }`}
              >
                {s}
                <span className="ml-1.5 tabular-nums text-subtle">{countOf(s)}</span>
              </button>
            ))}
          </div>
          <select className="input w-auto" value={severity} onChange={(e) => setSeverity(e.target.value as AlertSeverity | 'all')} aria-label="Filter by severity">
            <option value="all">All severities</option>
            <option value="critical">Critical</option>
            <option value="warning">Warning</option>
            <option value="info">Info</option>
          </select>
          {actionError && <span role="alert" className="text-xs text-severity-critical">{actionError}</span>}
        </div>

        {loading && <Loading label="Loading alerts…" />}
        {error && <ErrorState message={error} onRetry={reload} />}
        {alerts && filtered.length === 0 && (
          <EmptyState title={status === 'open' ? 'No open alerts' : 'No resolved alerts'} hint="Nothing matches the current filters." />
        )}
        {alerts && filtered.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px]">
              <thead className="border-b">
                <tr>
                  <th className="th">Severity</th>
                  <th className="th">Type</th>
                  <th className="th">Vehicle</th>
                  <th className="th">Description</th>
                  <th className="th">Raised</th>
                  <th className="th" />
                </tr>
              </thead>
              <tbody className="divide-y">
                {filtered.map((a) => (
                  <tr key={a.id} className="transition-colors hover:bg-raised">
                    <td className="td"><SeverityBadge severity={a.severity} /></td>
                    <td className="td whitespace-nowrap">{ALERT_TYPE_LABEL[a.type]}</td>
                    <td className="td">
                      <Link to={`/vehicles/${a.vehicle_id}`} className="font-mono text-xs font-semibold hover:text-accent-hover">
                        {a.vehicle?.registration_number}
                      </Link>
                    </td>
                    <td className="td max-w-md text-muted">{a.description}</td>
                    <td className="td whitespace-nowrap text-muted" title={formatDateTime(a.triggered_at)}>
                      {formatRelative(a.triggered_at)}
                    </td>
                    <td className="td whitespace-nowrap text-right">
                      <Link to={`/vehicles/${a.vehicle_id}`} className="btn-ghost h-7 px-2 text-xs">Inspect</Link>
                      <button className="btn-secondary h-7 px-2 text-xs" disabled={busyId === a.id} onClick={() => toggle(a)}>
                        {a.status === 'open' ? 'Resolve' : 'Reopen'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  )
}
