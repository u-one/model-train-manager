import { PRODUCT_TYPE_SET } from '@/constants/productTypes'
import type { ProductApiOutput, ProductDetailApiOutput } from '@/lib/contracts/api'

export async function loadProductDetail(response: Response, signal: AbortSignal) {
  const product: ProductDetailApiOutput = await response.json()
  const isSet = product.type === PRODUCT_TYPE_SET
  const relation = isSet ? 'set-components' : 'parent-sets'
  const result = await fetch(`/api/products/${product.id}/${relation}`, { signal })
  const data = result.ok ? await result.json() : {}
  const related: ProductApiOutput[] = (isSet ? data.components : data.parentSets) ?? []
  return { product, related }
}
