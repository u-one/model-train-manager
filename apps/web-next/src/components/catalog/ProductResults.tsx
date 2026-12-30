import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import ProductCard from '@/components/ProductCard'
import ProductListItem from '@/components/ProductListItem'
import BulkTagEditDialog from '@/components/BulkTagEditDialog'
import { Tags } from 'lucide-react'
import type { ProductApiOutput } from '@/lib/contracts/api'
import type { ViewMode } from '@/hooks/useViewMode'

interface Props {
  products?: ProductApiOutput[]
  viewMode: ViewMode
  refresh: () => void
}

export default function ProductResults({ products, viewMode, refresh }: Props) {
  const router = useRouter()
  const { data: session } = useSession()
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set())
  const [showBulkTagDialog, setShowBulkTagDialog] = useState(false)

  if (!products) return null

  const handleProductClick = (productId: number) => {
    router.push(`/products/${productId}`)
  }

  const allSelected = products.every(product => selectedIds.has(product.id))
  const handleSelectAll = () => {
    if (allSelected) {
      setSelectedIds(new Set())
    } else {
      setSelectedIds(new Set(products.map(p => p.id)))
    }
  }

  const handleSelectProduct = (id: number, e: React.ChangeEvent<HTMLInputElement>) => {
    e.stopPropagation()
    const newSelected = new Set(selectedIds)
    if (newSelected.has(id)) {
      newSelected.delete(id)
    } else {
      newSelected.add(id)
    }
    setSelectedIds(newSelected)
  }

  const handleBulkTagComplete = () => {
    setSelectedIds(new Set())
    refresh()
  }

  const list = viewMode === 'list'
  const Item = list ? ProductListItem : ProductCard
  return (
    <>
      {/* 一括操作ツールバー */}
      {session && products.length > 0 && (
        <BulkToolbar allSelected={allSelected} count={selectedIds.size}
          onSelectAll={handleSelectAll} onOpen={() => setShowBulkTagDialog(true)} />
      )}

      {products.length === 0 ? (
        <p className="text-gray-500 text-center py-12">製品が見つかりませんでした</p>
      ) : (
        <div className={list ? 'bg-white border rounded-lg divide-y overflow-hidden'
          : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4'}>
          {products.map(product => (
            <div key={product.id} className={list ? 'flex items-center hover:bg-gray-50' : 'relative'}>
              {session && (
                <input
                  type="checkbox"
                  aria-label={product.name + 'を選択'}
                  checked={selectedIds.has(product.id)}
                  onChange={e => handleSelectProduct(product.id, e)}
                  className={list ? 'ml-4 h-4 w-4' : 'absolute top-2 left-2 z-10 h-5 w-5'}
                />
              )}
              <div className="flex-1 cursor-pointer">
                <Item product={product} onClick={() => handleProductClick(product.id)} />
              </div>
            </div>
          ))}
        </div>
      )}
      {/* 一括タグ編集ダイアログ */}
      {showBulkTagDialog && (
        <BulkTagEditDialog
          selectedProductIds={Array.from(selectedIds)}
          onClose={() => setShowBulkTagDialog(false)}
          onComplete={handleBulkTagComplete}
        />
      )}
    </>
  )
}

function BulkToolbar({ allSelected, count, onSelectAll, onOpen }: {
  allSelected: boolean
  count: number
  onSelectAll: () => void
  onOpen: () => void
}) {
  return (
    <div className="mb-4 flex items-center justify-between bg-white border border-gray-200 rounded-lg p-3">
      <div className="flex items-center space-x-4">
        <label className="flex items-center space-x-2 cursor-pointer">
          <input
            type="checkbox"
            checked={allSelected}
            onChange={onSelectAll}
            className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
          />
          <span className="text-sm text-gray-700">
            全選択 ({count > 0 ? `${count}件選択中` : ''})
          </span>
        </label>
      </div>
      {count > 0 && (
        <button
          onClick={onOpen}
          className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
        >
          <Tags className="w-4 h-4" />
          <span>一括タグ編集</span>
        </button>
      )}
    </div>
  )
}
