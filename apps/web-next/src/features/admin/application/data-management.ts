import 'server-only'
import { prisma } from '@/lib/prisma'
import { ApiError } from '@/lib/server/api-errors'

import { removeVehicles, removeProducts, lockProducts, countLinkedVehicles } from '../infrastructure/deletion'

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
    const ids = await lockProducts(tx, productIds)
    if (!ids.length) return { deletedCount: 0 }

    // ロック待機中に確定した車両を検出するため、別の文で確認する。
    const relatedCount = await countLinkedVehicles(tx, ids)
    if (relatedCount > 0) {
      throw new ApiError(`削除対象の製品に関連する保有車両が${relatedCount}件あります`, 409, 'CONFLICT')
    }
    const { deletedCount } = await removeProducts(tx, { ids })
    return { deletedCount }
  }, { isolationLevel: 'ReadCommitted' })
}

export function deleteOwnedVehiclesByIds(ownedVehicleIds: number[]) {
  return prisma.$transaction(async tx => {
    const { deletedCount } = await removeVehicles(tx, { ids: ownedVehicleIds })
    return { deletedCount }
  })
}
