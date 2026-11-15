import type { Alert, Trip } from '../types/database'
import { ALERT_TYPE_LABEL } from './status'

export interface ActivityEvent {
  id: string
  at: string
  vehicleId: string
  reg: string
  text: string
  kind: 'start' | 'end' | 'alert'
}

// The feed is derived from trips and alerts, so it never needs its own table.
export function buildActivity(trips: Trip[], alerts: Alert[]): ActivityEvent[] {
  const events: ActivityEvent[] = []
  for (const t of trips) {
    const reg = t.vehicle?.registration_number ?? 'Vehicle'
    const from = t.start_location.split(',')[0]
    const to = t.end_location.split(',')[0]
    events.push({ id: `s-${t.id}`, at: t.started_at, vehicleId: t.vehicle_id, reg, kind: 'start', text: `Started trip ${from} → ${to}` })
    if (t.ended_at) {
      events.push({ id: `e-${t.id}`, at: t.ended_at, vehicleId: t.vehicle_id, reg, kind: 'end', text: `Completed trip at ${to}` })
    }
  }
  for (const a of alerts) {
    events.push({
      id: `a-${a.id}`,
      at: a.triggered_at,
      vehicleId: a.vehicle_id,
      reg: a.vehicle?.registration_number ?? 'Vehicle',
      kind: 'alert',
      text: `${ALERT_TYPE_LABEL[a.type]} alert raised`,
    })
  }
  return events.sort((a, b) => +new Date(b.at) - +new Date(a.at))
}

