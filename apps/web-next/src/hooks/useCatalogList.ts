import { useEffect, useState } from 'react'
import type { OwnedVehicleListApiOutput, ProductListApiOutput } from '@/lib/contracts/api'

const defaults = {
  search: '', brand: '', type: '', statusFilter: '', conditionFilter: '', independentFilter: '',
  showSetSingle: false, selectedTags: [] as number[], noTagsCategories: [] as string[],
  tagOperator: 'OR' as 'AND' | 'OR'
}

type Catalog = { products: ProductListApiOutput; 'owned-vehicles': OwnedVehicleListApiOutput }
export type Filters = typeof defaults
export type ChangeFilters = (changes: Partial<Filters>) => void

export function useCatalogList<K extends keyof Catalog>(kind: K, owner = '') {
  const products = kind === 'products'
  const [params, setParams] = useState({
    ...defaults, sortBy: products ? 'createdAt' : 'purchaseDate',
    sortOrder: products ? 'asc' : 'desc', page: 1, limit: 100
  })
  const [revision, setRevision] = useState(0)
  const url = catalogUrl(kind, params)
  const key = JSON.stringify([url, owner, revision])
  const [result, setResult] = useState<{ key: string; data?: Catalog[K] }>()
  useEffect(() => {
    if (!products && !owner) return
    const controller = new AbortController()
    const { signal } = controller
    async function load() {
      try {
        const response = await fetch(url, { signal })
        if (!response.ok) throw new Error(String(response.status))
        const data: Catalog[K] = await response.json()
        if (!signal.aborted) setResult({ key, data })
      } catch {
        if (!signal.aborted) setResult({ key })
      }
    }
    load()
    return () => controller.abort()
  }, [url, key, products, owner])

  const update = (changes: Partial<typeof params>) =>
    setParams(prev => ({ ...prev, page: 1, ...changes }))
  const loading = result?.key !== key
  return {
    params, update, reset: () => update(defaults), setPage: (page: number) => update({ page }),
    refresh: () => setRevision(n => n + 1), loading,
    failed: !loading && !result?.data, data: loading ? undefined : result?.data
  }
}

type CatalogParams = Filters & { sortBy: string; sortOrder: string; page: number; limit: number }

function catalogUrl(kind: keyof Catalog, params: CatalogParams) {
  const { statusFilter, conditionFilter, independentFilter, showSetSingle,
    selectedTags, tagOperator, noTagsCategories, ...common } = params
  const query = new URLSearchParams()
  const values = {
    ...common, status: statusFilter, condition: conditionFilter, isIndependent: independentFilter,
    excludeSetSingle: kind === 'products' && !showSetSingle ? 'true' : '',
    tags: selectedTags.join(','), tag_operator: selectedTags.length ? tagOperator : '',
    no_tags_categories: noTagsCategories.join(',')
  }
  for (const [key, value] of Object.entries(values)) {
    if (value !== '') query.set(key, String(value))
  }

  return `/api/${kind}?${query}`
}
