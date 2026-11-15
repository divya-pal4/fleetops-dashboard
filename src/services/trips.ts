import { supabase } from '../lib/supabase'
import type { RoutePoint, Trip } from '../types/database'
import { unwrap } from './unwrap'

const SELECT =
  '*, vehicle:vehicles(registration_number, vehicle_type), driver:drivers(full_name)'

export async function fetchTrips(): Promise<Trip[]> {
  return unwrap<Trip[]>(
    await supabase.from('trips').select(SELECT).order('started_at', { ascending: false }),
  )
}

export async function fetchTripRoute(tripId: string): Promise<RoutePoint[]> {
  return unwrap<RoutePoint[]>(
    await supabase
      .from('trip_route_points')
      .select('seq, latitude, longitude, speed_kmph, recorded_at')
      .eq('trip_id', tripId)
      .order('seq'),
  )
}
