import 'server-only'
import { prisma } from '@/lib/prisma'
import type { ProductInput } from '@/lib/contracts/product'
import { ApiError } from '@/lib/server/api-errors'
import { matchingProductIds } from '../infrastructure/matching'
import { findProductForUpdate, updateProductRecord } from '../infrastructure/records'
import { createProductRecord } from './create-record'
import { synchronizeSetMembership } from './set-membership'

export function createProduct(input: Omit<ProductInput, 'linkOwnedVehicleId'>, userId: number) {
  return prisma.$transaction(tx => createProductRecord(tx, input, userId))
}

export async function createImportedProduct(input: ProductInput, userId: number) {
  return prisma.$transaction(async tx => {
    const duplicates = await matchingProductIds(tx, input.brand, input.productCode)
    if (duplicates.length > 0) {
      throw new ApiError('同じメーカー・品番の製品が既にあります', 409, 'CONFLICT')
    }
    return createProductRecord(tx, input, userId)
  })
}

export async function updateProduct(productId: number, input: ProductInput) {
  return prisma.$transaction(async tx => {
    const existing = await findProductForUpdate(tx, productId)
    if (!existing) throw new ApiError('製品が見つかりません', 404, 'NOT_FOUND')

    const product = await updateProductRecord(tx, productId, input)
    if (existing.type !== input.type || existing.parentCode !== (input.parentCode || null) || input.setProductIds !== undefined) {
      await synchronizeSetMembership(tx, product.id, input)
    }
    return product
  })
}
