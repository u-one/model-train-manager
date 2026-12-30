import { useEffect, useState } from 'react'
import type { AdminStatsApiOutput, AdminUsersApiOutput } from '../contracts'

type AdminResources = {
  users: AdminUsersApiOutput
  stats: AdminStatsApiOutput
}

export function useAdminResource<K extends keyof AdminResources>(kind: K) {
  const [result, setResult] = useState<{ kind: K; data?: AdminResources[K] }>()

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    async function load() {
      try {
        const response = await fetch('/api/admin/' + kind, { signal })
        const data = response.ok ? await response.json() : undefined
        if (!signal.aborted) setResult({ kind, data })
      } catch (error) {
        if (signal.aborted) return
        console.error('Admin ' + kind + ' fetch error:', error)
        setResult({ kind })
      }
    }
    void load()
    return () => controller.abort()
  }, [kind])

  return { loading: result?.kind !== kind, data: result?.kind === kind ? result.data : undefined }
}
