import 'server-only'
import { prisma } from '@/lib/prisma'
import { ApiError } from '@/lib/server/api-errors'

import { removeVehicles, removeProducts, countLinkedVehicles } from '../infrastructure/deletion'

export function deleteAllOwnedVehicles() {
  return prisma.$transaction(tx => removeVehicles(tx, { all: true }))
}

export function deleteAllProductData() {
  return prisma.$transaction(async tx => {
    const vehicles = await removeVehicles(tx, { all: true })
    const products = await removeProducts(tx, { all: true })
    return {
      ...products,
      deletedOwnedVehicles: vehicles.deletedCount,
      deletedMaintenanceRecords: vehicles.deletedMaintenanceRecords
    }
  })
}

export function deleteProductsByIds(productIds: number[]) {
  return prisma.$transaction(async tx => {
    const relatedCount = await countLinkedVehicles(tx, productIds)
    if (relatedCount > 0) {
      throw new ApiError(`削除対象の製品に関連する保有車両が${relatedCount}件あります`, 409, 'CONFLICT')
    }
    const { deletedCount } = await removeProducts(tx, { ids: productIds })
    return { deletedCount }
  })
}

export function deleteOwnedVehiclesByIds(ownedVehicleIds: number[]) {
  return prisma.$transaction(async tx => {
    const { deletedCount } = await removeVehicles(tx, { ids: ownedVehicleIds })
    return { deletedCount }
  })
}
