import { useEffect, useState } from 'react'
import type { AdminTagApiOutput } from '@/lib/contracts/api'

export function useAdminTags() {
  const [result, setResult] = useState<{
    key: string
    data?: { tags: AdminTagApiOutput[]; total: number }
  }>()
  const [categoryFilter, setCategoryFilter] = useState<string>('')
  const [page, setPage] = useState(1)
  const limit = 100

  const [revision, setRevision] = useState(0)
  const fetchTags = () => setRevision(value => value + 1)

  const params = new URLSearchParams({
    limit: String(limit),
    offset: String((page - 1) * limit),
    includeProductCount: 'true'
  })
  if (categoryFilter) params.set('category', categoryFilter)
  const url = `/api/tags?${params}`
  const key = `${revision}:${url}`

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    async function load() {
      try {
        const response = await fetch(url, { signal })
        if (!response.ok) throw new Error(String(response.status))
        const data = await response.json()
        if (!signal.aborted) setResult({ key, data })
      } catch {
        if (!signal.aborted) setResult({ key })
      }
    }
    void load()
    return () => controller.abort()
  }, [url, key])

  const loading = result?.key !== key
  const data = loading ? undefined : result?.data
  return {
    tags: data?.tags ?? [], total: data?.total ?? 0, loading, failed: !loading && !data,
    categoryFilter, setCategoryFilter, page, setPage, limit, fetchTags
  }
}
