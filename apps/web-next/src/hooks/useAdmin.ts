'use client'

import { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'

export function useAdminStatus(email: string | null) {
  const [result, setResult] = useState<{ email: string; isAdmin: boolean }>()
  useEffect(() => {
    if (!email) return
    const controller = new AbortController()
    const { signal } = controller
    async function check(owner: string) {
      try {
        const response = await fetch('/api/admin/status', { signal })
        const data = response.ok ? await response.json() : null
        if (signal.aborted) return
        setResult({ email: owner, isAdmin: data?.email === owner && data.isAdmin === true })
      } catch (error) {
        if (signal.aborted) return
        console.error('Failed to check admin status:', error)
        setResult({ email: owner, isAdmin: false })
      }
    }
    void check(email)
    return () => controller.abort()
  }, [email])

  return {
    loading: !!email && result?.email !== email,
    isAdmin: result?.email === email && result.isAdmin
  }
}

export function useAdmin() {
  const { data: session, status } = useSession()
  const access = useAdminStatus(status === 'authenticated' ? session?.user?.email ?? null : null)
  return { isAdmin: access.isAdmin, loading: status === 'loading' || access.loading }
}
