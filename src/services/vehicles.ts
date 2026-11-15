import { supabase } from '../lib/supabase'
import type { Vehicle } from '../types/database'
import { unwrap } from './unwrap'

const SELECT = '*, driver:drivers(id, full_name, phone, license_number)'

export async function fetchVehicles(): Promise<Vehicle[]> {
  return unwrap<Vehicle[]>(
    await supabase.from('vehicles').select(SELECT).order('registration_number'),
  )
}
