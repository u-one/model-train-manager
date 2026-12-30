'use client'

import { AdminProductTable } from '@/features/products/ui'
import AdminDeleteDialog from '@/components/admin/AdminDeleteDialog'
import { useState } from 'react'
import { AdminToolbar, AdminPager } from '@/components/admin/AdminListControls'
import { useAdminList } from '@/hooks/useAdminList'

export default function AdminProducts() {
  const {
    rows: products, pagination, loading, failed, refresh,
    searchTerm, handleSearchChange, page, changePage,
    selectedIds, allSelected, handleSelectAll, toggleSelection
  } = useAdminList('products')
  const [scope, setScope] = useState<'selected' | 'all' | null>(null)

  if (failed) {
    return (
      <div role="alert">
        一覧の取得に失敗しました。
        <button onClick={refresh} className="ml-2 underline">再試行</button>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">製品管理</h1>
        <p className="text-gray-600 mt-2">
          全ユーザーの製品データを管理・削除できます
        </p>
      </div>

      <AdminToolbar placeholder="製品名・メーカー・品番で検索"
        searchTerm={searchTerm} handleSearchChange={handleSearchChange}
        disabled={scope !== null} setScope={setScope} selectedCount={selectedIds.size}
        total={pagination?.total ?? 0} shown={products.length} />

      {/* 製品テーブル */}
      <AdminProductTable products={products} selectedIds={selectedIds} disabled={scope !== null}
        allSelected={allSelected} handleSelectAll={handleSelectAll} toggleSelection={toggleSelection} />

      <AdminPager page={page} totalPages={pagination?.totalPages ?? 0}
        changePage={changePage} disabled={scope !== null} />

      {scope && (
        <AdminDeleteDialog target="products" scope={scope} selectedIds={selectedIds}
          onClose={() => setScope(null)} refresh={refresh} />
      )}
    </div>
  )
}
