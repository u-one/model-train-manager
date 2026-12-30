import 'server-only'
import type { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import type { OwnedVehicleInput } from '@/lib/contracts/owned-vehicle'
import { ApiError } from '@/lib/server/api-errors'
import { autoRegisterSetComponents } from './set-components'
import { insertVehicle, replaceVehicle, saveVehicleImages } from '../infrastructure/save'
import { resolveProductId } from './resolve-product'
import { requireOwnedVehicle } from './ownership'

export async function createOwnedVehicle(input: OwnedVehicleInput, userId: number) {
  return prisma.$transaction(tx => createOwnedVehicleInTransaction(tx, input, userId))
}

export async function createOwnedVehicleInTransaction(
  tx: Prisma.TransactionClient,
  input: OwnedVehicleInput,
  userId: number
) {
  const productId = await resolveProductId(tx, input)
  const vehicle = await insertVehicle(tx, input, userId, productId)
  const components = productId ? await autoRegisterSetComponents(
    productId,
    userId,
    vehicle.id,
    vehicle.product?.name ?? '',
    vehicle.managementId,
    vehicle.currentStatus,
    vehicle.storageCondition,
    vehicle.purchaseDate,
    tx
  ) : []

  return { vehicle, componentOwnedVehicles: components }
}

export async function updateOwnedVehicle(vehicleId: number, input: OwnedVehicleInput, userId: number) {
  return prisma.$transaction(async tx => {
    await requireOwnedVehicle(tx, vehicleId, userId)
    const productId = await resolveProductId(tx, input)
    return replaceVehicle(tx, vehicleId, userId, input, productId)
  })
}

export async function updateOwnedVehicleImageUrls(vehicleId: number, imageUrls: string[], userId: number) {
  const result = await saveVehicleImages(vehicleId, userId, imageUrls)
  if (result.count === 0) throw new ApiError('保有車両が見つかりません', 404, 'NOT_FOUND')
  return { imageUrls }
}
