import type { AlertSeverity, AlertType, VehicleStatus } from '../types/database'

// Single source of truth for status colours/labels (map markers, badges, charts).
export const STATUS_META: Record<VehicleStatus, { label: string; color: string }> = {
  active: { label: 'Active', color: '#34d399' },
  idle: { label: 'Idle', color: '#fbbf24' },
  offline: { label: 'Offline', color: '#8491a8' },
  maintenance: { label: 'Maintenance', color: '#a78bfa' },
}
export const STATUS_ORDER: VehicleStatus[] = ['active', 'idle', 'offline', 'maintenance']

export const SEVERITY_META: Record<AlertSeverity, { label: string; color: string; rank: number }> = {
  critical: { label: 'Critical', color: '#f87171', rank: 0 },
  warning: { label: 'Warning', color: '#fbbf24', rank: 1 },
  info: { label: 'Info', color: '#60a5fa', rank: 2 },
}

export const ALERT_TYPE_LABEL: Record<AlertType, string> = {
  low_fuel: 'Low fuel / battery',
  vehicle_offline: 'Vehicle offline',
  overspeed: 'Overspeed',
  unusual_idle: 'Unusual idle',
}
