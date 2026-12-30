import { useEffect, useState } from 'react'

interface PublicStats {
  totalProducts: number
  recentProducts: Array<{
    id: number
    name: string
    brand: string
    productCode: string | null
    type: string
    createdAt: string
    productTags: Array<{
      tag: {
        id: number
        name: string
        category: string
      }
    }>
  }>
  popularTags: Array<{
    id: number
    name: string
    category: string
    _count: {
      productTags: number
    }
  }>
}

export interface UserStats {
  totalOwnedVehicles: number
  ownedVehiclesByStatus: Array<{
    currentStatus: string
    _count: number
  }>
  recentOwnedVehicles: Array<{
    id: number
    managementId: string
    currentStatus: string
    product?: {
      id: number
      name: string
      brand: string
      productCode: string | null
    }
    independentVehicle?: {
      name: string
      brand: string | null
    }
  }>
  recentActivity: number
}

function useStats<T>(url: string, owner?: string | null) {
  const [result, setResult] = useState<{ owner: string; data: T | null }>()
  useEffect(() => {
    if (!owner) return
    const controller = new AbortController()
    const { signal } = controller
    fetch(url, { signal })
      .then(response => response.ok ? response.json() : null)
      .then(data => {
        if (!signal.aborted) setResult({ owner, data })
      })
      .catch(error => {
        if (signal.aborted) return
        console.error('Failed to fetch stats:', error)
        setResult({ owner, data: null })
      })
    return () => controller.abort()
  }, [url, owner])
  return result?.owner === owner ? result?.data : undefined
}

export function useHomeStats(email: string | null | undefined, pending: boolean) {
  const publicStats = useStats<PublicStats>('/api/stats/public', 'public')
  const userStats = useStats<UserStats>('/api/stats/user', pending ? null : email)
  return { publicStats, userStats, recentVehicles: userStats?.recentOwnedVehicles ?? [], loading: pending || (!!email && userStats === undefined) }
}
