'use client'

import { ReactNode, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { useAdminStatus } from '@/hooks/useAdmin'
import AdminLayout from '@/components/admin/AdminLayout'

interface AdminLayoutPageProps {
  children: ReactNode
}

export default function AdminLayoutPage({ children }: AdminLayoutPageProps) {
  const { data: session, status } = useSession()
  const email = status === 'authenticated' ? session?.user?.email ?? null : null
  // アカウント切替時に一覧・操作中のダイアログ・認可結果をまとめて破棄する。
  return (
    <AdminGuard key={email} email={email} pending={status === 'loading'}>
      {children}
    </AdminGuard>
  )
}

function AdminGuard({ children, email, pending }: AdminLayoutPageProps & { email: string | null; pending: boolean }) {
  const router = useRouter()
  const { isAdmin, loading } = useAdminStatus(email)

  useEffect(() => {
    if (pending || loading || isAdmin) return
    router.push(email ? '/' : '/auth/signin')
  }, [pending, loading, isAdmin, email, router])

  if (pending || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">認証確認中...</p>
        </div>
      </div>
    )
  }

  if (!isAdmin) {
    return null
  }

  return <AdminLayout>{children}</AdminLayout>
}
