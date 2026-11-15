import type { PostgrestError } from '@supabase/supabase-js'

// Turn a Supabase { data, error } result into data-or-throw, so hooks can use
// one error path. Rows are cast to our hand-written row types (see types/).
export function unwrap<T>(result: { data: unknown; error: PostgrestError | null }): T {
  if (result.error) throw new Error(result.error.message)
  return (result.data ?? []) as T
}
