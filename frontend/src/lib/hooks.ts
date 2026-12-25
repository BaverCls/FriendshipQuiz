import { useCallback, useEffect, useRef, useState } from 'react'
import { toApiError } from '../data'
import type { ApiError } from '../../../shared/contracts'

export type AsyncState<T> = { data?: T; error?: ApiError; loading: boolean }

/** Loads on mount and whenever `key` changes; `reload` refetches while keeping the current data on screen. */
export function useAsync<T>(load: () => Promise<T>, key: string) {
  const [state, setState] = useState<AsyncState<T> & { key: string }>({ loading: true, key })
  const loader = useRef(load)
  const run = useRef(0)
  useEffect(() => { loader.current = load })

  const reload = useCallback(async () => {
    const id = ++run.current
    try {
      const data = await loader.current()
      if (id === run.current) setState({ data, loading: false, key })
    } catch (error) {
      if (id === run.current) setState({ error: toApiError(error), loading: false, key })
    }
  }, [key])

  useEffect(() => {
    void reload()
    return () => { run.current++ }
  }, [reload])

  const setData = useCallback((data: T) => setState({ data, loading: false, key }), [key])
  // A key change renders as loading immediately instead of flashing the previous record.
  const current: AsyncState<T> = state.key === key ? state : { loading: true }
  return { ...current, reload, setData }
}

const query = '(prefers-reduced-motion: reduce)'
export const prefersReducedMotion = () => window.matchMedia(query).matches

export const wait = (ms: number) => new Promise<void>(resolve => { setTimeout(resolve, ms) })

