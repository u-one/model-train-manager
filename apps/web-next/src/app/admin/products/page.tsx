'use client'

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
      <div className="bg-white rounded-lg shadow">
        <div className="px-6 py-4 border-b">
          <div className="flex items-center">
            <input
              type="checkbox"
              checked={allSelected}
              onChange={handleSelectAll}
              disabled={scope !== null}
              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
            />
            <span className="ml-2 text-sm font-medium text-gray-700">
              全選択
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  選択
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  メーカー
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  品番
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  商品名
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  種別
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  保有数
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  登録日
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {products.map((product) => (
                <tr
                  key={product.id}
                  className={`hover:bg-gray-50 ${
                    selectedIds.has(product.id) ? 'bg-blue-50' : ''
                  }`}
                >
                  <td className="px-6 py-4 whitespace-nowrap">
                    <input
                      type="checkbox"
                      checked={selectedIds.has(product.id)}
                      disabled={scope !== null}
                      onChange={() => toggleSelection(product.id)}
                      className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                    />
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {product.brand}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {product.productCode || '-'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {product.name}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-gray-100 text-gray-800">
                      {product.type}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {product._count?.ownedVehicles || 0}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {new Date(product.createdAt).toLocaleDateString('ja-JP')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {products.length === 0 && (
          <div className="text-center py-12">
            <p className="text-gray-500">該当する製品がありません</p>
          </div>
        )}
      </div>

      <AdminPager page={page} totalPages={pagination?.totalPages ?? 0}
        changePage={changePage} disabled={scope !== null} />

      {scope && (
        <AdminDeleteDialog target="products" scope={scope} selectedIds={selectedIds}
          onClose={() => setScope(null)} refresh={refresh} />
      )}
    </div>
  )
}
