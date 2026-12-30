'use client'

import { useCatalogList } from '@/hooks/useCatalogList'
import CatalogLayout from '@/components/catalog/CatalogLayout'
import ProductResults from '@/components/catalog/ProductResults'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import ViewModeToggle from '@/components/ViewModeToggle'
import Pagination from '@/components/Pagination'
import { useViewMode } from '@/hooks/useViewMode'

export default function ProductsPage() {
  const router = useRouter()
  const { data: session } = useSession()
  const viewer = session?.user.email ?? ''
  const { params, update, reset, setPage, refresh, data, loading, failed } =
    useCatalogList('products', viewer)
  const { sortBy, sortOrder, page } = params
  const pagination = data?.pagination
  const { viewMode, setViewMode } = useViewMode()
  return (
    <CatalogLayout filters={params} update={update} reset={reset}>
      {/* メインコンテンツ */}
      <main className="flex-1 p-3 lg:p-6">
        {/* ヘッダー */}
        <div className="mb-6">
          <div className="flex flex-col lg:flex-row lg:justify-between lg:items-center gap-4">
            <div>
              <h1 className="text-xl lg:text-2xl font-bold text-gray-900">製品一覧</h1>
              {pagination && (
                <div className="text-sm text-gray-600 mt-1">
                  {pagination.total}件中 {(page - 1) * pagination.limit + 1}-{Math.min(page * pagination.limit, pagination.total)}件を表示
                </div>
              )}
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <ProductSort sortBy={sortBy} sortOrder={sortOrder} update={update} />

              <div className="flex items-center gap-2 flex-wrap">
                {/* 表示形式切り替え */}
                <ViewModeToggle viewMode={viewMode} onViewModeChange={setViewMode} />

                {/* ログイン時のボタン群 */}
                {session && (
                  <>
                    <button
                      onClick={() => router.push('/products/new')}
                      className="bg-blue-600 text-white px-3 py-2 rounded text-sm hover:bg-blue-700 whitespace-nowrap"
                    >
                      製品追加
                    </button>
                    <button
                      onClick={() => router.push('/import')}
                      className="bg-green-600 text-white px-3 py-2 rounded text-sm hover:bg-green-700 whitespace-nowrap"
                    >
                      CSVインポート
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        <ProductResults key={viewer} products={data?.products} viewMode={viewMode} refresh={refresh} />
        {failed ? (
            <p role="alert">一覧の取得に失敗しました。<button onClick={refresh}>再試行</button></p>
          ) : loading ? (
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">読み込み中...</p>
          </div>
        ) : (
          <>
            {/* ページネーション */}
            {pagination && (
              <Pagination
                currentPage={page}
                totalPages={pagination.totalPages}
                onPageChange={setPage}
              />
            )}
          </>
        )}
      </main>
    </CatalogLayout>
  )
}

function ProductSort({ sortBy, sortOrder, update }: {
  sortBy: string
  sortOrder: string
  update: (changes: { sortBy?: string; sortOrder?: string }) => void
}) {
  const ascending = sortOrder === 'asc'
  return (
    <div className="flex items-center space-x-2">
      <label className="text-sm text-gray-700 whitespace-nowrap">並び順:</label>
      <select
        value={sortBy}
        onChange={(e) => update({ sortBy: e.target.value })}
        className="border border-gray-300 rounded px-2 py-1 text-sm flex-1 sm:flex-none"
      >
        <option value="createdAt">登録順</option>
        <option value="name">名称</option>
        <option value="brandCode">メーカー＋品番</option>
        <option value="category">分類順</option>
      </select>
      <button
        onClick={() => update({ sortOrder: ascending ? 'desc' : 'asc' })}
        className="px-2 py-1 border border-gray-300 rounded text-sm hover:bg-gray-100"
        title={ascending ? '昇順' : '降順'}
      >
        {ascending ? '↑' : '↓'}
      </button>
    </div>
  )
}
