// Row types mirror supabase/schema.sql. Numeric columns arrive from PostgREST
// as JSON numbers, timestamps as ISO strings.

export type VehicleStatus = 'active' | 'idle' | 'offline' | 'maintenance'
export type EnergyType = 'fuel' | 'battery'
export type TripStatus = 'in_progress' | 'completed' | 'cancelled'
export type AlertType = 'low_fuel' | 'vehicle_offline' | 'overspeed' | 'unusual_idle'
export type AlertSeverity = 'info' | 'warning' | 'critical'
export type AlertStatus = 'open' | 'resolved'

export interface Driver {
  id: string
  full_name: string
  phone: string | null
  license_number: string | null
}

export interface Vehicle {
  id: string
  registration_number: string
  vehicle_type: string
  make_model: string | null
  status: VehicleStatus
  driver_id: string | null
  energy_type: EnergyType
  energy_level: number
  ignition_on: boolean
  latitude: number | null
  longitude: number | null
  speed_kmph: number
  last_seen_at: string | null
  driver: Driver | null
}

export interface Trip {
  id: string
  vehicle_id: string
  driver_id: string | null
  start_location: string
  end_location: string
  start_lat: number
  start_lng: number
  end_lat: number
  end_lng: number
  distance_km: number
  duration_min: number
  avg_speed_kmph: number
  max_speed_kmph: number
  started_at: string
  ended_at: string | null
  status: TripStatus
  vehicle: Pick<Vehicle, 'registration_number' | 'vehicle_type'> | null
  driver: Pick<Driver, 'full_name'> | null
}

export interface RoutePoint {
  seq: number
  latitude: number
  longitude: number
  speed_kmph: number | null
  recorded_at: string
}

export interface Alert {
  id: string
  vehicle_id: string
  trip_id: string | null
  type: AlertType
  severity: AlertSeverity
  status: AlertStatus
  description: string
  triggered_at: string
  resolved_at: string | null
  vehicle: Pick<Vehicle, 'registration_number'> | null
}
