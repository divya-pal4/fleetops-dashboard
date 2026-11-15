import { useCallback } from 'react'
import { fetchAlerts } from '../services/alerts'
import { fetchTripRoute, fetchTrips } from '../services/trips'
import { fetchVehicles } from '../services/vehicles'
import { useAsync } from './useAsync'

export const useVehicles = () => useAsync(fetchVehicles)
export const useTrips = () => useAsync(fetchTrips)
export const useAlerts = () => useAsync(fetchAlerts)

// Route points are fetched on demand for the selected trip only.
export function useTripRoute(tripId: string | null) {
  const fetcher = useCallback(() => fetchTripRoute(tripId ?? ''), [tripId])
  return useAsync(fetcher, tripId)
}
