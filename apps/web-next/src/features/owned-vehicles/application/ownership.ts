import type { Prisma } from '@prisma/client'
import { ApiError } from '@/lib/server/api-errors'
import { findOwnedVehicleId } from '../infrastructure/save'

export async function requireOwnedVehicle(tx: Prisma.TransactionClient, id: number, userId: number) {
  const vehicle = await findOwnedVehicleId(tx, id, userId)
  if (!vehicle) throw new ApiError('保有車両が見つかりません', 404, 'NOT_FOUND')
  return vehicle
}
