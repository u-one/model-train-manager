'use client'

import { use } from 'react'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import ProductCard from '@/components/ProductCard'
import ProductListItem from '@/components/ProductListItem'
import ViewModeToggle from '@/components/ViewModeToggle'
import ItemsContainer from '@/components/ItemsContainer'
import { Detail, DetailLoading, DetailActions, DetailImages, DetailSection, Field } from '@/components/shared/Detail'
import { useViewMode } from '@/hooks/useViewMode'
import { useAdmin } from '@/hooks/useAdmin'
import { getCategoryColor } from '@/constants/tags'
import { PRODUCT_TYPE_SET, PRODUCT_TYPE_SET_SINGLE } from '@/constants/productTypes'
import type { ProductApiOutput, ProductDetailApiOutput } from '@/lib/contracts/api'

type Product = ProductDetailApiOutput

async function loadProduct(response: Response, signal: AbortSignal) {
  const product: Product = await response.json()
  const isSet = product.type === PRODUCT_TYPE_SET
  const relation = isSet ? 'set-components' : 'parent-sets'
  const result = await fetch(`/api/products/${product.id}/${relation}`, { signal })
  const data = result.ok ? await result.json() : {}
  const related: ProductApiOutput[] = (isSet ? data.components : data.parentSets) ?? []
  return { product, related }
}

export default function ProductDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const { data: session, status } = useSession()
  const path = '/products/' + id
  if (status === 'loading') return <DetailLoading />
  return (
    <Detail key={`${path}:${session?.user.id ?? status}`} path={path} list="/products" load={loadProduct}>
      {({ product, related }) => (
        <>
          <ProductHeader product={product} />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div><DetailImages images={product.imageUrls} /></div>
            <ProductInfo product={product} />
          </div>
          <RealVehicles vehicles={product.realVehicles} />
          {product.type === PRODUCT_TYPE_SET
            ? <SetComponents product={product} setComponents={related} signedIn={!!session} />
            : <ParentSets parentSets={related} />}
          {session && <Ownership ownedVehicles={product.ownedVehicles} />}
        </>
      )}
    </Detail>
  )
}

function ProductHeader({ product }: { product: Product }) {
  const router = useRouter()
  const { data: session } = useSession()
  const { isAdmin } = useAdmin()
  const confirmation = `製品「${product.name}」を削除してもよろしいですか？\n\nこの操作は取り消せません。`
  return (
    <div className="mb-6">
      <button onClick={() => router.push('/products')} className="text-blue-600 hover:text-blue-800 mb-4">
        ← 戻る
      </button>
      <div className="flex justify-between items-start">
        <h1 className="text-3xl font-bold text-gray-900">{product.name}</h1>
        {session && (
          <DetailActions path={`/products/${product.id}`} list="/products"
            confirmation={isAdmin ? confirmation : undefined} />
        )}
      </div>
    </div>
  )
}

function ProductInfo({ product }: { product: Product }) {
  return (
    <div className="space-y-6">
      <DetailSection title="基本情報">
        <div className="space-y-3">
          <div className="flex justify-between">
            <span className="text-gray-600">メーカー:</span>
            <span className="font-medium">{product.brand}</span>
          </div>
          {product.productCode && (
            <div className="flex justify-between">
              <span className="text-gray-600">品番:</span>
              <span className="font-medium">{product.productCode}</span>
            </div>
          )}
          <div className="flex justify-between">
            <span className="text-gray-600">タイプ:</span>
            <span className="font-medium">{product.type}</span>
          </div>
          {product.releaseYear && (
            <div className="flex justify-between">
              <span className="text-gray-600">発売年:</span>
              <span className="font-medium">{product.releaseYear}年</span>
            </div>
          )}
          {product.priceIncludingTax !== null && (
            <div className="flex justify-between">
              <span className="text-gray-600">価格:</span>
              <span className="font-medium text-lg">¥{product.priceIncludingTax.toLocaleString()}</span>
            </div>
          )}
        </div>
      </DetailSection>
      {product.description && (
        <DetailSection title="説明">
          <p className="text-gray-700 whitespace-pre-wrap">{product.description}</p>
        </DetailSection>
      )}
      {product.productTags.length > 0 && (
        <DetailSection title="タグ">
          <div className="flex flex-wrap gap-2">
            {product.productTags.map((productTag) => (
              <span
                key={productTag.tag.id}
                className={`px-3 py-1 rounded-full text-sm font-medium ${getCategoryColor(productTag.tag.category)}`}
              >
                {productTag.tag.name}
              </span>
            ))}
          </div>
        </DetailSection>
      )}
    </div>
  )
}

function RealVehicles({ vehicles }: { vehicles: Product['realVehicles'] }) {
  if (!vehicles.length) return null
  return (
    <div className="mt-8">
      <DetailSection title="実車情報">
        <div className="space-y-4">
          {vehicles.map(vehicle => (
            <div key={vehicle.id} className="border-l-4 border-blue-500 pl-4">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                <Field label="形式">{vehicle.vehicleType}</Field>
                <Field label="会社">{vehicle.company}</Field>
                <Field label="製造年">{vehicle.manufacturingYear}</Field>
                <Field label="運用路線">{vehicle.operationLine}</Field>
              </div>
              {vehicle.notes && <p className="mt-2 text-gray-700 text-sm">{vehicle.notes}</p>}
            </div>
          ))}
        </div>
      </DetailSection>
    </div>
  )
}

function SetComponents({ product, setComponents, signedIn }: {
  product: Product
  setComponents: ProductApiOutput[]
  signedIn: boolean
}) {
  const router = useRouter()
  const { viewMode, setViewMode } = useViewMode()
  return (
    <div className="mt-8 bg-white p-6 rounded-lg shadow">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-semibold text-gray-900">
          セット構成車両 ({setComponents.length}両)
        </h2>
        <div className="flex items-center space-x-4">
          <ViewModeToggle viewMode={viewMode} onViewModeChange={setViewMode} />
          {signedIn && (
            <button
              onClick={() => router.push(`/products/new?type=${PRODUCT_TYPE_SET_SINGLE}&parentCode=${product.productCode}&parentSetId=${product.id}&brand=${encodeURIComponent(product.brand)}`)}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
            >
              + セット単品を追加
            </button>
          )}
        </div>
      </div>
      <ItemsContainer
        items={setComponents}
        viewMode={viewMode}
        renderGridItem={(component) => (
          <ProductCard
            product={component}
            onClick={() => router.push(`/products/${component.id}`)}
          />
        )}
        renderListItem={(component) => (
          <ProductListItem
            product={component}
            onClick={() => router.push(`/products/${component.id}`)}
          />
        )}
        gridClassName="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
        emptyState={
          <p className="text-gray-500 text-center py-8">
            セット構成車両が未登録です。上のボタンからセット単品を追加してください。
          </p>
        }
      />
    </div>
  )
}

function ParentSets({ parentSets }: { parentSets: ProductApiOutput[] }) {
  const router = useRouter()
  if (!parentSets.length) return null
  return (
    <div className="mt-8 bg-white p-6 rounded-lg shadow">
      <h2 className="text-xl font-semibold text-gray-900 mb-4">
        所属セット ({parentSets.length}件)
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {parentSets.map((parentSet) => (
          <div
            key={parentSet.id}
            className="border rounded-lg p-4 hover:shadow-md transition-shadow cursor-pointer"
            onClick={() => router.push(`/products/${parentSet.id}`)}
          >
            {parentSet.imageUrls.length > 0 ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={parentSet.imageUrls[0]}
                alt={parentSet.name}
                className="w-full h-32 object-cover rounded-md mb-3"
              />
            ) : (
              <div className="w-full h-32 bg-gray-200 rounded-md flex items-center justify-center mb-3">
                <span className="text-gray-400">画像なし</span>
              </div>
            )}
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">{parentSet.brand}</span>
                <span className="text-gray-600">{parentSet.type}</span>
              </div>
              {parentSet.productCode && (
                <p className="text-sm text-gray-600">品番: {parentSet.productCode}</p>
              )}
              <h3 className="font-medium text-gray-900 line-clamp-2">{parentSet.name}</h3>
              <div className="flex justify-between items-center">
                {parentSet.priceIncludingTax !== null && (
                  <span className="text-lg font-semibold text-green-600">
                    ¥{parentSet.priceIncludingTax.toLocaleString()}
                  </span>
                )}
                <span className="text-sm text-gray-600">
                  保有: {parentSet._count?.ownedVehicles || 0}両
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function Ownership({ ownedVehicles }: { ownedVehicles: Product['ownedVehicles'] }) {
  return (
    <div className="mt-8 bg-white p-6 rounded-lg shadow">
      <h2 className="text-xl font-semibold mb-4">
        保有状況 ({ownedVehicles.length}両)
      </h2>
      {ownedVehicles.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {ownedVehicles.map((owned) => (
            <div key={owned.id} className="border rounded-lg p-4">
              <div className="flex justify-between items-center">
                <span className="font-medium">{owned.managementId}</span>
                <span className="text-sm text-gray-600">{owned.user?.name ?? '未設定'}</span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-gray-500">まだ保有されていません</p>
      )}
    </div>
  )
}
