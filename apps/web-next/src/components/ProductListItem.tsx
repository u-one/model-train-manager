import { getCategoryColor } from '@/constants/tags'
import { getProductTypeLabel, getProductTypeColor } from '@/constants/productTypes'
import { Product } from '@/types/domain'
import VehicleImage from '@/components/shared/VehicleImage'

interface ProductListItemProps {
  product: Product
  onClick?: () => void
}

export default function ProductListItem({ product, onClick }: ProductListItemProps) {
  const parts = productDisplay(product)
  return (
    <div className="bg-white rounded shadow hover:shadow-md transition-shadow cursor-pointer p-3 mb-2" onClick={onClick}>
      <DesktopProduct {...parts} />
      <MobileProduct {...parts} />
    </div>
  )
}

function productDisplay(product: Product) {
  const tags = product.productTags ?? []
  const displayed = tags.slice(0, 3)
  const remaining = tags.length - displayed.length
  const owned = product._count?.ownedVehicles ?? 0
  const badges = displayed.map(({ tag }) => (
    <span key={tag.id} className={`px-1.5 py-0.5 rounded text-[10px] ${getCategoryColor(tag.category)}`}>
      {tag.name}
    </span>
  ))
  const type = (
    <span className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${getProductTypeColor(product.type)}`}>
      {getProductTypeLabel(product.type)}
    </span>
  )
  const price = product.priceIncludingTax === null ? null : '¥' + product.priceIncludingTax.toLocaleString()
  const image = product.imageUrls?.[0]
  const brand = (
    <>
      <span className="font-medium">{product.brand}</span>
      {product.productCode && (
        <>
          <span className="mx-1 sm:mx-0">|</span>
          <span>{product.productCode}</span>
        </>
      )}
    </>
  )

  return { name: product.name, image, brand, type, price, badges, remaining, owned }
}

type ProductDisplay = ReturnType<typeof productDisplay>

function DesktopProduct({ name, image, brand, type, price, badges, remaining, owned }: ProductDisplay) {
  return (
    <div className="hidden sm:flex gap-3 items-center">
      {/* 画像 */}
      <div className="w-16 h-11 flex-shrink-0">
        <VehicleImage
          imageUrl={image}
          alt={name}
          className="w-16 h-11 object-contain"
          size="sm"
        />
      </div>

      {/* 製品情報 */}
      <div className="flex-1 min-w-0">
        <div className="font-semibold text-gray-900 text-sm mb-1 truncate">
          {name}
        </div>
        <div className="text-xs text-gray-600 flex items-center gap-2 flex-wrap">
          {brand}
          <span>|</span>
          {type}

          {price !== null && (
            <>
              <span>|</span>
              <span>{price}</span>
            </>
          )}
          {badges.length > 0 && (
            <>
              <span>|</span>
              {badges}
              {remaining > 0 && (
                <span className="text-gray-500">+{remaining}</span>
              )}
            </>
          )}
        </div>
      </div>

      {/* 保有数 */}
      <div className="flex items-center gap-3 flex-shrink-0 text-xs text-gray-600">
        {owned > 0 && (
          <span className="whitespace-nowrap">保有: {owned}</span>
        )}
      </div>
    </div>
  )
}

function MobileProduct({ name, image, brand, type, price, badges, owned }: ProductDisplay) {
  return (
    <div className="sm:hidden">
      <div className="flex gap-3 mb-2">
        {/* 画像 */}
        <div className="w-20 h-15 flex-shrink-0">
          <VehicleImage
            imageUrl={image}
            alt={name}
            className="w-20 h-15 object-contain"
            size="sm"
          />
        </div>

        {/* タイトルと基本情報 */}
        <div className="flex-1 min-w-0">
          <div className="font-semibold text-gray-900 text-sm mb-1 line-clamp-2">
            {name}
          </div>
          <div className="text-xs text-gray-600 mb-1">
            {brand}
          </div>
          <div className="flex items-center gap-2">
            {type}
            {price !== null && (
              <span className="text-xs text-gray-600">
                {price}
              </span>
            )}
            {badges.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {badges}
              </div>
            )}

            {owned > 0 && (
              <span className="text-xs text-gray-600">
                保有: {owned}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
