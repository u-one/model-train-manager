import type { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { ownedVehicleInputToData, type OwnedVehicleInput } from '@/lib/contracts/owned-vehicle'

const ownedVehicleInclude = {
  product: { include: { realVehicles: true, productTags: { include: { tag: true } } } },
  independentVehicle: true,
  maintenanceRecords: { orderBy: { maintenanceDate: 'desc' as const } }
} as const

export function findOwnedVehicleId(tx: Prisma.TransactionClient, id: number, userId: number) {
  return tx.ownedVehicle.findFirst({ where: { id, userId }, select: { id: true } })
}

export function insertVehicle(
  tx: Prisma.TransactionClient, input: OwnedVehicleInput, userId: number, productId: number | null
) {
  return tx.ownedVehicle.create({
    data: {
      ...ownedVehicleInputToData(input, userId),
      productId,
      ...(input.vehicleType === 'INDEPENDENT' && input.independentVehicle
        ? { independentVehicle: { create: input.independentVehicle } }
        : {})
    },
    include: ownedVehicleInclude
  })
}

export async function replaceVehicle(
  tx: Prisma.TransactionClient, vehicleId: number, userId: number, input: OwnedVehicleInput, productId: number | null
) {
  const independentVehicle = input.vehicleType === 'INDEPENDENT' ? input.independentVehicle : undefined
  const mapped = ownedVehicleInputToData(input, userId)
  const data: Prisma.OwnedVehicleUncheckedUpdateInput = {
    managementId: mapped.managementId,
    productId,
    purchaseDate: mapped.purchaseDate,
    purchasePriceExcludingTax: mapped.purchasePriceExcludingTax,
    purchasePriceIncludingTax: mapped.purchasePriceIncludingTax,
    purchaseStore: mapped.purchaseStore,
    purchaseCondition: mapped.purchaseCondition,
    currentStatus: mapped.currentStatus,
    storageCondition: mapped.storageCondition,
    maintenanceNotes: mapped.maintenanceNotes,
    notes: mapped.notes,
    imageUrls: mapped.imageUrls
  }

  await tx.ownedVehicle.update({ where: { id: vehicleId, userId }, data })
  if (independentVehicle) {
    await tx.independentVehicle.upsert({
      where: { ownedVehicleId: vehicleId, ownedVehicle: { userId } },
      create: { ...independentVehicle, ownedVehicle: { connect: { id: vehicleId, userId } } },
      update: independentVehicle
    })
  } else {
    await tx.independentVehicle.deleteMany({ where: { ownedVehicleId: vehicleId, ownedVehicle: { userId } } })
  }
  return tx.ownedVehicle.findUniqueOrThrow({ where: { id: vehicleId, userId }, include: ownedVehicleInclude })
}

export function saveVehicleImages(id: number, userId: number, imageUrls: string[]) {
  return prisma.ownedVehicle.updateMany({ where: { id, userId }, data: { imageUrls } })
}

export function removeVehicle(id: number, userId: number) {
  return prisma.ownedVehicle.deleteMany({ where: { id, userId } })
}

export async function removeUserVehicles(tx: Prisma.TransactionClient, userId: number) {
  const maintenance = await tx.maintenanceRecord.deleteMany({ where: { ownedVehicle: { userId } } })
  const vehicles = await tx.ownedVehicle.deleteMany({ where: { userId } })
  return { deletedCount: vehicles.count, deletedMaintenanceRecords: maintenance.count }
}
