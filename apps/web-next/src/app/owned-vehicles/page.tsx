'use client'

import { useCatalogList } from '@/hooks/useCatalogList'
import { MAX_CONVERSION_COUNT } from '@/constants/conversion'
import { useState } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import CatalogLayout from '@/components/catalog/CatalogLayout'
import VehicleActions from '@/components/catalog/VehicleActions'
import VehicleResults from '@/components/catalog/VehicleResults'
import ViewModeToggle from '@/components/ViewModeToggle'
import AuthGuard from '@/components/AuthGuard'
import Pagination from '@/components/Pagination'
import { useViewMode } from '@/hooks/useViewMode'

export default function OwnedVehiclesPage() {
  const { data: session, status } = useSession()
  const owner = status === 'authenticated' ? session?.user?.email ?? '' : ''
  return (
    <AuthGuard requireAuth={true}>
      <VehicleCatalog key={owner} owner={owner} />
    </AuthGuard>
  )
}

function VehicleCatalog({ owner }: { owner: string }) {
  const router = useRouter()
  const { params, update, reset, setPage, refresh, data, loading, failed } =
    useCatalogList('owned-vehicles', owner)
  const { sortBy, sortOrder, page, limit } = params
  const vehicles = data?.ownedVehicles ?? []
  const pagination = data?.pagination
  const { viewMode, setViewMode } = useViewMode()
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set())
  const [selectMode, setSelectMode] = useState(false)
  const toggleSelected = (vehicleId: number) => {
    setSelectedIds(prev => {
      const next = new Set(prev)
      if (next.has(vehicleId)) next.delete(vehicleId)
      else if (next.size < MAX_CONVERSION_COUNT) next.add(vehicleId)
      return next
    })
  }

  return (
    <CatalogLayout owned filters={params} update={update} reset={reset}>
      {/* メインコンテンツ */}
      <main className="flex-1 p-3 lg:p-6">
        {/* ヘッダー */}
        <div className="mb-6">
          <div className="flex flex-col lg:flex-row lg:justify-between lg:items-center gap-4">
            <div>
              <h1 className="text-xl lg:text-2xl font-bold text-gray-900">保有車両</h1>
              {pagination && (
                <div className="text-sm text-gray-600 mt-1">
                  {pagination.total}両中 {(page - 1) * pagination.limit + 1}-{Math.min(page * pagination.limit, pagination.total)}両を表示
                </div>
              )}
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              {/* 表示件数選択 */}
              <div className="flex items-center space-x-2">
                <label className="text-sm text-gray-700 whitespace-nowrap">表示件数:</label>
                <select
                  value={limit}
                  onChange={(e) => update({ limit: Number(e.target.value) })}
                  className="border border-gray-300 rounded px-2 py-1 text-sm"
                >
                  <option value={10}>10件</option>
                  <option value={25}>25件</option>
                  <option value={50}>50件</option>
                  <option value={100}>100件</option>
                  <option value={200}>200件</option>
                  <option value={500}>500件</option>
                  <option value={1000}>1000件</option>
                </select>
              </div>

              {/* ソート選択 */}
              <div className="flex items-center space-x-2">
                <label className="text-sm text-gray-700 whitespace-nowrap">並び順:</label>
                <select
                  value={sortBy}
                  onChange={(e) => update({ sortBy: e.target.value })}
                  className="border border-gray-300 rounded px-2 py-1 text-sm flex-1 sm:flex-none"
                >
                  <option value="purchaseDate">購入日</option>
                  <option value="createdAt">登録順</option>
                  <option value="name">名称</option>
                  <option value="managementId">管理ID</option>
                  <option value="productCode">品番</option>
                  <option value="category">分類順</option>
                </select>
                <button
                  onClick={() => update({ sortOrder: sortOrder === 'asc' ? 'desc' : 'asc' })}
                  className="px-2 py-1 border border-gray-300 rounded text-sm hover:bg-gray-100"
                  title={sortOrder === 'asc' ? '昇順' : '降順'}
                >
                  {sortOrder === 'asc' ? '↑' : '↓'}
                </button>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                {/* 表示形式切り替え */}
                <ViewModeToggle viewMode={viewMode} onViewModeChange={setViewMode} />

                {/* ボタン群 */}
                <button
                  onClick={() => router.push('/owned-vehicles/new')}
                  className="bg-blue-600 text-white px-3 py-2 rounded text-sm hover:bg-blue-700 whitespace-nowrap"
                >
                  車両追加
                </button>
                <button
                  onClick={() => router.push('/import')}
                  className="bg-green-600 text-white px-3 py-2 rounded text-sm hover:bg-green-700 whitespace-nowrap"
                >
                  CSVインポート
                </button>
                <VehicleActions
                  canConvert={vehicles.some(vehicle => vehicle.independentVehicle)}
                  hasVehicles={vehicles.length > 0}
                  selectMode={selectMode}
                  setSelectMode={setSelectMode}
                  selectedIds={selectedIds}
                  setSelectedIds={setSelectedIds}
                  refresh={refresh}
                />
              </div>
            </div>
          </div>
        </div>

        {failed ? (
            <p role="alert">一覧の取得に失敗しました。<button onClick={refresh}>再試行</button></p>
          ) : loading ? (
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">読み込み中...</p>
          </div>
        ) : (
          <>
            <VehicleResults vehicles={vehicles} viewMode={viewMode} selectMode={selectMode}
              selectedIds={selectedIds} toggleSelected={toggleSelected} />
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
