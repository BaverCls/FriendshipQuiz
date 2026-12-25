import { useState } from 'react'
import type { Page } from '../../../shared/contracts'
import { toApiError } from '../data'
import { toast } from '../ui/toast'
import { useAsync } from './hooks'

/** First page through useAsync, later pages appended on request. */
export function usePages<T>(load: (offset?: number) => Promise<Page<T>>, key: string) {
  const { data, error, loading, reload, setData } = useAsync(() => load(), key)
  const [loadingMore, setLoadingMore] = useState(false)
  const more = async () => {
    if (!data || data.nextOffset === null) return
    setLoadingMore(true)
    try {
      const next = await load(data.nextOffset)
      setData({ items: [...data.items, ...next.items], nextOffset: next.nextOffset })
    } catch (cause) { toast(toApiError(cause).message, 'error') }
    setLoadingMore(false)
  }
  return { page: data, items: data?.items, hasMore: data?.nextOffset != null, error, loading, loadingMore, more, reload, setData }
}
