import { useCallback, useEffect, useState } from 'react'

export interface AsyncState<T> {
  data: T | undefined
  loading: boolean
  error: string | null
  reload: () => void
}

// The one place that wraps a data-fetching effect. Pages use the small
// domain hooks below instead of writing useEffect themselves.
// `fetcher` must be a stable reference (module-level function or useCallback).
// Pass `key = null` to skip fetching (e.g. nothing selected yet).
export function useAsync<T>(fetcher: () => Promise<T>, key: string | null = ''): AsyncState<T> {
  const [state, setState] = useState<{ key: string | null; data?: T; error: string | null }>({
    key: null,
    error: null,
  })
  const [version, setVersion] = useState(0)

  useEffect(() => {
    if (key === null) return
    let cancelled = false
    fetcher()
      .then((data) => !cancelled && setState({ key, data, error: null }))
      .catch((e: unknown) => {
        if (!cancelled) setState({ key, error: e instanceof Error ? e.message : 'Something went wrong' })
      })
    return () => {
      cancelled = true
    }
  }, [fetcher, key, version])

  const reload = useCallback(() => setVersion((v) => v + 1), [])
  // Loading is derived: we are loading until a result exists for the current key.
  const fresh = state.key === key
  return {
    data: fresh ? state.data : undefined,
    error: fresh ? state.error : null,
    loading: key !== null && !fresh,
    reload,
  }
}
