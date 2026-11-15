import type { Vehicle } from '../types/database'

export type VehicleWithPosition = Vehicle & { latitude: number; longitude: number }

// Only vehicles with a valid position can be drawn on the map.
export function hasPosition(v: Vehicle): v is VehicleWithPosition {
  return (
    typeof v.latitude === 'number' &&
    typeof v.longitude === 'number' &&
    Math.abs(v.latitude) <= 90 &&
    Math.abs(v.longitude) <= 180
  )
}
