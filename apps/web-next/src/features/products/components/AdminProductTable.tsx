import type { ProductApiOutput } from '@/lib/contracts/api'

type Props = {
  products: ProductApiOutput[]
  selectedIds: Set<number>
  disabled: boolean
  allSelected: boolean
  handleSelectAll: () => void
  toggleSelection: (id: number) => void
}

export function AdminProductTable({ products, selectedIds, disabled, allSelected, handleSelectAll, toggleSelection }: Props) {
  return (
    <div className="bg-white rounded-lg shadow">
      <div className="px-6 py-4 border-b">
        <div className="flex items-center">
          <input
            type="checkbox"
            checked={allSelected}
            onChange={handleSelectAll}
            disabled={disabled}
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
              {['選択', 'メーカー', '品番', '商品名', '種別', '保有数', '登録日'].map(label => (
                <th key={label} className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {products.map((product) => (
              <ProductRow key={product.id} product={product} selected={selectedIds.has(product.id)}
                disabled={disabled} toggleSelection={toggleSelection} />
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
  )
}

function ProductRow({ product, selected, disabled, toggleSelection }: {
  product: ProductApiOutput
  selected: boolean
  disabled: boolean
  toggleSelection: (id: number) => void
}) {
  return (
    <tr
      className={`hover:bg-gray-50 ${
        selected ? 'bg-blue-50' : ''
      }`}
    >
      <td className="px-6 py-4 whitespace-nowrap">
        <input
          type="checkbox"
          checked={selected}
          disabled={disabled}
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
  )
}
