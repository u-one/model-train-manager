import { prisma } from '@/lib/prisma'
import type { ProductInput } from '@/lib/contracts/product'
import { ApiError } from '@/lib/server/api-errors'
import { findProductId } from '@/features/products/matching'
import { createProductRecord } from '@/features/products/registration'
import { findLinkTarget, linkVehicle } from '../infrastructure/product-links'

export function createLinkedProduct(input: ProductInput, ownedVehicleId: number, userId: number) {
  return prisma.$transaction(async tx => {
    const product = await createProductRecord(tx, input, userId)
    const vehicle = await findLinkTarget(tx, ownedVehicleId, userId)
    if (!vehicle) throw new ApiError('保有車両が見つかりません', 404, 'NOT_FOUND')
    await linkVehicle(tx, vehicle.id, userId, product.id)
    return product
  })
}

export async function linkProductToOwnedVehicle(productId: number, ownedVehicleId: number, userId: number) {
  return prisma.$transaction(async tx => {
    const [product, ownedVehicle] = await Promise.all([
      findProductId(tx, productId),
      findLinkTarget(tx, ownedVehicleId, userId)
    ])
    if (!product || !ownedVehicle) throw new ApiError('製品または保有車両が見つかりません', 404, 'NOT_FOUND')
    return linkVehicle(tx, ownedVehicleId, userId, productId)
  })
}
