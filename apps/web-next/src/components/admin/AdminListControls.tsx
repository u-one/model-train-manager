import { Search, Trash2, AlertCircle } from 'lucide-react'

interface ToolbarProps {
  placeholder: string
  searchTerm: string
  handleSearchChange: (value: string) => void
  disabled: boolean
  setScope: (scope: 'selected' | 'all') => void
  selectedCount: number
  total: number
  shown: number
}

export function AdminToolbar({
  placeholder, searchTerm, handleSearchChange, disabled, setScope, selectedCount, total, shown
}: ToolbarProps) {
  return (
    <div className="bg-white rounded-lg shadow p-6 mb-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-4 flex-1">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <input
              type="text"
              placeholder={placeholder}
              value={searchTerm}
              onChange={(e) => handleSearchChange(e.target.value)}
              disabled={disabled}
              className="pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 w-full"
            />
          </div>
        </div>

        <div className="flex items-center space-x-3">
          {selectedCount > 0 && (
            <button
              disabled={disabled}
              onClick={() => setScope('selected')}
              className="bg-red-600 text-white px-4 py-2 rounded-md hover:bg-red-700 flex items-center space-x-2"
            >
              <Trash2 className="h-4 w-4" />
              <span>選択項目を削除 ({selectedCount}件)</span>
            </button>
          )}

          <button
            disabled={disabled}
            onClick={() => setScope('all')}
            className="bg-red-800 text-white px-4 py-2 rounded-md hover:bg-red-900 flex items-center space-x-2"
          >
            <AlertCircle className="h-4 w-4" />
            <span>全削除</span>
          </button>
        </div>
      </div>

      <div className="flex items-center space-x-4 text-sm text-gray-600">
        <span>全{total}件中 {shown}件表示</span>
        {selectedCount > 0 && (
          <span className="text-blue-600">{selectedCount}件選択中</span>
        )}
      </div>
    </div>

  )
}

interface PagerProps {
  page: number
  totalPages: number
  changePage: (page: number) => void
  disabled: boolean
}

export function AdminPager({ page, totalPages, changePage, disabled }: PagerProps) {
  if (totalPages <= 1) return null
  return (
    <div className="flex justify-center mt-6">
      <div className="flex items-center space-x-2">
        <button
          onClick={() => changePage(page - 1)}
          disabled={disabled || page === 1}
          className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:bg-gray-100 disabled:text-gray-400 disabled:cursor-not-allowed transition-colors"
        >
          前へ
        </button>
        <span className="px-4 py-2 text-gray-900 font-medium bg-gray-50 rounded-md border">
          {page} / {totalPages}
        </span>
        <button
          onClick={() => changePage(page + 1)}
          disabled={disabled || page === totalPages}
          className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:bg-gray-100 disabled:text-gray-400 disabled:cursor-not-allowed transition-colors"
        >
          次へ
        </button>
      </div>
    </div>
  )
}
