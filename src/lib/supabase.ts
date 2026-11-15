import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anonKey = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? import.meta.env.VITE_SUPABASE_ANON_KEY) as string | undefined

export const isSupabaseConfigured = Boolean(url && anonKey)

// createClient throws on an empty URL, so fall back to a placeholder; the app
// shows a setup screen instead (see App.tsx) and never uses this client then.
export const supabase = createClient(url || 'http://localhost:54321', anonKey || 'missing-anon-key')
