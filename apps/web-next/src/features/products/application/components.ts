import type { Session } from 'next-auth'
import { PRODUCT_TYPE_SET, PRODUCT_TYPE_SET_SINGLE } from '@/constants/productTypes'
import type { ComponentInput } from '../contracts'
import { productInputSchema } from '@/lib/contracts/product'
import { ApiError } from '@/lib/server/api-errors'
import { findSet, findComponents } from '../infrastructure/components'
import { createProduct } from './products'

async function requireSet(id: number) {
  const product = await findSet(id)
  if (!product || product.type !== PRODUCT_TYPE_SET) {
    throw new ApiError('製品が見つからないか、セットではありません', 400, 'VALIDATION_ERROR')
  }
  return product
}

export async function listSetComponents(id: number, session: Session | null) {
  return findComponents(id, await requireSet(id), session)
}

export async function createSetComponent(id: number, component: ComponentInput, userId: number) {
  const set = await requireSet(id)
  const input = productInputSchema.parse({
    ...component,
    type: PRODUCT_TYPE_SET_SINGLE,
    parentCode: set.productCode,
    setProductIds: [id]
  })
  return createProduct(input, userId)
}
