import { supabase } from '../lib/supabase'
import type { Alert, AlertStatus } from '../types/database'
import { unwrap } from './unwrap'

export async function fetchAlerts(): Promise<Alert[]> {
  return unwrap<Alert[]>(
    await supabase
      .from('alerts')
      .select('*, vehicle:vehicles(registration_number)')
      .order('triggered_at', { ascending: false }),
  )
}

export async function setAlertStatus(id: string, status: AlertStatus): Promise<void> {
  const { error } = await supabase
    .from('alerts')
    .update({ status, resolved_at: status === 'resolved' ? new Date().toISOString() : null })
    .eq('id', id)
  if (error) throw new Error(error.message)
}
