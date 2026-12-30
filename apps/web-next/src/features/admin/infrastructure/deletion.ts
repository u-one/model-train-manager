import type { Prisma } from '@prisma/client'

type Selection = { all: true } | { ids: number[] }

export function countLinkedVehicles(tx: Prisma.TransactionClient, ids: number[]) {
  return tx.ownedVehicle.count({ where: { productId: { in: ids } } })
}

export async function removeVehicles(tx: Prisma.TransactionClient, selection: Selection) {
  const maintenance = 'all' in selection
    ? await tx.maintenanceRecord.deleteMany({})
    : await tx.maintenanceRecord.deleteMany({ where: { ownedVehicleId: { in: selection.ids } } })
  const vehicles = 'all' in selection
    ? await tx.ownedVehicle.deleteMany({})
    : await tx.ownedVehicle.deleteMany({ where: { id: { in: selection.ids } } })
  return { deletedCount: vehicles.count, deletedMaintenanceRecords: maintenance.count }
}

export async function removeProducts(tx: Prisma.TransactionClient, selection: Selection) {
  const realVehicles = 'all' in selection
    ? await tx.realVehicle.deleteMany({})
    : await tx.realVehicle.deleteMany({ where: { productId: { in: selection.ids } } })
  const products = 'all' in selection
    ? await tx.product.deleteMany({})
    : await tx.product.deleteMany({ where: { id: { in: selection.ids } } })
  return { deletedCount: products.count, deletedRealVehicles: realVehicles.count }
}
