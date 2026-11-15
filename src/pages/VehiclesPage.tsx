import { useState } from 'react'
import { Card } from '../components/ui/Card'
import { PageHeader } from '../components/ui/PageHeader'
import { SearchInput } from '../components/ui/SearchInput'
import { EmptyState, ErrorState, Loading } from '../components/ui/States'
import { VehiclesTable } from '../components/vehicles/VehiclesTable'
import { useVehicles } from '../hooks/useFleetData'
import type { VehicleStatus } from '../types/database'
import { STATUS_META, STATUS_ORDER } from '../utils/status'

export function VehiclesPage() {
  const { data: vehicles, error, loading, reload } = useVehicles()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<VehicleStatus | 'all'>('all')

  const normalize = (s: string) => s.replace(/\s+/g, '').toLowerCase()
  const filtered = (vehicles ?? []).filter(
    (v) =>
      (status === 'all' || v.status === status) &&
      normalize(v.registration_number).includes(normalize(search)),
  )
  const countOf = (s: VehicleStatus) => (vehicles ?? []).filter((v) => v.status === s).length

  return (
    <>
      <PageHeader title="Vehicles" subtitle="Registered vehicles, live status and assigned drivers" />
      <Card flush>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b p-3">
          <SearchInput value={search} onChange={setSearch} placeholder="Search registration number" />
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by status">
            {(['all', ...STATUS_ORDER] as const).map((s) => (
              <button
                key={s}
                onClick={() => setStatus(s)}
                aria-pressed={status === s}
                className={`h-8 rounded border px-2.5 text-xs font-medium transition-colors ${
                  status === s ? 'border-accent bg-accent-soft text-accent-hover' : 'text-muted hover:bg-raised hover:text-fg'
                }`}
              >
                {s === 'all' ? 'All' : STATUS_META[s].label}
                <span className="ml-1.5 tabular-nums text-subtle">{s === 'all' ? vehicles?.length ?? 0 : countOf(s)}</span>
              </button>
            ))}
          </div>
        </div>
        {loading && <Loading label="Loading vehicles…" />}
        {error && <ErrorState message={error} onRetry={reload} />}
        {vehicles && filtered.length === 0 && (
          <EmptyState title="No vehicles match" hint="Try a different registration number or status filter." />
        )}
        {vehicles && filtered.length > 0 && <VehiclesTable vehicles={filtered} />}
      </Card>
    </>
  )
}
