import { useState } from 'react'
import TagFilter from '@/components/TagFilter'
import { PRODUCT_TYPES, PRODUCT_TYPE_SET_SINGLE } from '@/constants/productTypes'
import type { ChangeFilters, Filters } from '@/hooks/useCatalogList'

interface Props {
  owned?: boolean
  filters: Filters
  update: ChangeFilters
  reset: () => void
  children: React.ReactNode
}

export default function CatalogLayout({ owned, filters, update, reset, children }: Props) {
  const { search, brand, type, selectedTags, tagOperator, noTagsCategories,
    showSetSingle, statusFilter, conditionFilter, independentFilter } = filters
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false)
  const hasActiveFilters = [statusFilter, conditionFilter, independentFilter, search, brand, type,
    showSetSingle, selectedTags.length, noTagsCategories.length].some(Boolean)

  return (
    <div className="min-h-screen bg-gray-50">
      {/* モバイル用フィルタボタン */}
      <div className="lg:hidden bg-white border-b border-gray-200 p-4">
        <button
          onClick={() => setIsMobileFilterOpen(!isMobileFilterOpen)}
          className="flex items-center justify-center w-full px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 border border-gray-300 rounded-md hover:bg-gray-200"
        >
          <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.414A1 1 0 013 6.707V4z" />
          </svg>
          フィルタ {hasActiveFilters && <span className="ml-2 bg-blue-500 text-white text-xs px-2 py-1 rounded-full">●</span>}
        </button>
      </div>

      <div className="flex">
        {/* サイドバー（フィルタ） */}
        <aside className={`
          w-72 bg-gray-50 border-r border-gray-200 p-6 overflow-y-auto
          lg:block
          ${isMobileFilterOpen ? 'block' : 'hidden'}
          lg:relative absolute top-0 left-0 h-full z-10 lg:z-auto
        `}>
        <h3 className="text-lg font-semibold text-gray-900 mb-4">検索・フィルタ</h3>

        {/* 検索ボックス */}
        <div className="mb-6">
          <input
            type="text"
            placeholder={owned ? '管理ID・車両名で検索' : '製品名、メーカー、品番で検索'}
            value={search}
            onChange={(e) => update({ search: e.target.value })}
            className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:ring-blue-500 focus:border-blue-500"
          />
        </div>

        {owned && <VehicleFilters filters={filters} update={update} />}
        <ProductFilters filters={filters} update={update} owned={owned} />

        {/* タグフィルタ */}
        <div className="mb-6">
          <TagFilter
            selectedTags={selectedTags}
            operator={tagOperator}
            noTagsCategories={noTagsCategories}
            onTagsChange={value => update({ selectedTags: value })}
            onOperatorChange={value => update({ tagOperator: value })}
            onNoTagsCategoriesChange={value => update({ noTagsCategories: value })}
          />
        </div>

        {/* フィルタリセット */}
        {hasActiveFilters && (
          <button
            onClick={reset}
            className="w-full px-4 py-2 text-sm bg-red-500 text-white rounded hover:bg-red-600 transition-colors"
          >
            フィルタをクリア
          </button>
        )}

        {/* モバイル用閉じるボタン */}
        <div className="lg:hidden mt-6">
          <button
            onClick={() => setIsMobileFilterOpen(false)}
            className="w-full px-4 py-2 text-sm bg-gray-600 text-white rounded hover:bg-gray-700 transition-colors"
          >
            フィルタを閉じる
          </button>
        </div>
      </aside>
        {children}
      </div>
    </div>
  )
}

type FilterProps = Pick<Props, 'filters' | 'update' | 'owned'>

function VehicleFilters({ filters, update }: FilterProps) {
  const { statusFilter, conditionFilter, independentFilter } = filters
  return (
    <>
      {/* ステータスフィルタ */}
      <div className="mb-6">
        <div className="text-sm font-semibold text-gray-700 mb-3">ステータス</div>
        <select
          value={statusFilter}
          onChange={(e) => update({ statusFilter: e.target.value })}
          className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:ring-blue-500 focus:border-blue-500"
        >
          <option value="">すべて</option>
          <option value="NORMAL">正常</option>
          <option value="NEEDS_REPAIR">要修理</option>
          <option value="BROKEN">故障中</option>
        </select>
      </div>

      {/* 保管状態フィルタ */}
      <div className="mb-6">
        <div className="text-sm font-semibold text-gray-700 mb-3">保管状態</div>
        <select
          value={conditionFilter}
          onChange={(e) => update({ conditionFilter: e.target.value })}
          className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:ring-blue-500 focus:border-blue-500"
        >
          <option value="">すべて</option>
          <option value="WITH_CASE">ケースあり</option>
          <option value="WITHOUT_CASE">ケースなし</option>
        </select>
      </div>

      {/* 車両タイプフィルタ */}
      <div className="mb-6">
        <div className="text-sm font-semibold text-gray-700 mb-3">車両タイプ</div>
        <select
          value={independentFilter}
          onChange={(e) => update({ independentFilter: e.target.value })}
          className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:ring-blue-500 focus:border-blue-500"
        >
          <option value="">すべて</option>
          <option value="true">独立車両のみ</option>
          <option value="false">製品リンク済みのみ</option>
        </select>
      </div>
    </>
  )
}

function ProductFilters({ filters, update, owned }: FilterProps) {
  const { brand, type, showSetSingle } = filters
  const brands = ['KATO', 'TOMIX', 'マイクロエース', 'グリーンマックス']
  if (!owned) brands.push('モデモ')
  return (
    <>
      {/* メーカーフィルタ */}
      <div className="mb-6">
        <div className="text-sm font-semibold text-gray-700 mb-3">メーカー</div>
        <div className="space-y-2">
          {brands.map((b) => (
            <label key={b} className="flex items-center text-sm">
              <input
                type="radio"
                name="brand"
                checked={brand === b}
                onChange={() => update({ brand: brand === b ? '' : b })}
                className="mr-2"
              />
              {b}
            </label>
          ))}
        </div>
      </div>

      {/* 種別フィルタ */}
      <div className="mb-6">
        <div className="text-sm font-semibold text-gray-700 mb-3">種別</div>
        <div className="space-y-2">
          {PRODUCT_TYPES.map((t) => (
            <label key={t.value} className="flex items-center text-sm">
              <input
                type="checkbox"
                checked={type === t.value || (t.value === PRODUCT_TYPE_SET_SINGLE && showSetSingle)}
                onChange={() => {
                  if (!owned && t.value === PRODUCT_TYPE_SET_SINGLE) {
                    update({ showSetSingle: !showSetSingle })
                  } else {
                    update({ type: type === t.value ? '' : t.value })
                  }
                }}
                className="mr-2"
              />
              {t.label}
            </label>
          ))}
        </div>
      </div>
    </>
  )
}
