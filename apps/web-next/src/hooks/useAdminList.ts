import { useEffect, useState } from 'react'
import type { AdminOwnedVehicleApiOutput, PaginationApiOutput, ProductApiOutput } from '@/lib/contracts/api'

type AdminRows = {
  products: ProductApiOutput[]
  ownedVehicles: AdminOwnedVehicleApiOutput[]
}

export function useAdminList<K extends keyof AdminRows>(kind: K) {
  const [rows, setRows] = useState<AdminRows[K] | null>(null)
  const [pagination, setPagination] = useState<PaginationApiOutput | null>(null)
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [page, setPage] = useState(1)
  const [revision, setRevision] = useState(0)
  const [selection, setSelection] = useState(new Set<number>())

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    const load = async () => {
      const params = new URLSearchParams({ page: String(page), limit: '100' })
      if (searchTerm) params.set('search', searchTerm)
      if (kind === 'ownedVehicles') params.set('includeUserAndProduct', 'true')
      const path = kind === 'products' ? 'products' : 'owned-vehicles'
      try {
        const response = await fetch(`/api/${path}?${params}`, { signal })
        if (!response.ok) throw new Error(String(response.status))
        const data = await response.json()
        if (signal.aborted) return
        setRows(data[kind])
        setPagination(data.pagination)
      } catch {
        if (!signal.aborted) setFailed(true)
      } finally {
        if (!signal.aborted) setLoading(false)
      }
    }
    load()
    return () => controller.abort()
  }, [kind, page, searchTerm, revision])

  const resetList = () => {
    setSelection(new Set())
    setRows(null)
    setPagination(null)
    setFailed(false)
    setLoading(true)
  }

  const handleSearchChange = (value: string) => {
    if (value === searchTerm) return
    resetList()
    setSearchTerm(value)
    setPage(1)
  }

  const changePage = (next: number) => {
    if (next === page) return
    resetList()
    setPage(next)
  }

  const refresh = () => {
    resetList()
    setRevision(value => value + 1)
  }

  // 件数表示・チェック状態・削除リクエストは同じ表示範囲に限定する。
  const ids = (rows ?? []).map(row => row.id)
  const selectedIds = new Set(ids.filter(id => selection.has(id)))
  const allSelected = ids.length > 0 && ids.every(id => selection.has(id))
  const handleSelectAll = () => setSelection(new Set(allSelected ? [] : ids))
  const toggleSelection = (id: number) => {
    setSelection(previous => {
      const next = new Set(previous)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  return {
    rows: rows ?? [], pagination, loading, failed, refresh,
    searchTerm, handleSearchChange, page, changePage,
    selectedIds, allSelected, handleSelectAll, toggleSelection
  }
}
