import 'server-only'
import type { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { ApiError } from '@/lib/server/api-errors'

type Client = Prisma.TransactionClient

export { findOwnedVehicleId as findLinkTarget } from './save'

export async function linkVehicle(tx: Client, ownedVehicleId: number, userId: number, productId: number) {
  await tx.independentVehicle.deleteMany({ where: { ownedVehicleId, ownedVehicle: { userId } } })
  return tx.ownedVehicle.update({ where: { id: ownedVehicleId, userId }, data: { productId } })
}

export function listConversionTargets(ownedVehicleIds: number[], userId: number) {
  return prisma.ownedVehicle.findMany({
    where: { id: { in: ownedVehicleIds }, userId },
    include: { independentVehicle: true },
    orderBy: { id: 'asc' }
  })
}

type LinkSnapshot = { id: number, ownedVehicleId: number, updatedAt: Date }

export async function linkConversionGroup(tx: Client, vehicles: LinkSnapshot[], userId: number, productId: number) {
  const ids = vehicles.map(vehicle => vehicle.ownedVehicleId)
  // 照合後に編集・再作成された独立車両があれば、グループ全体を戻す。
  const removed = await tx.independentVehicle.deleteMany({
    where: {
      ownedVehicle: { userId },
      OR: vehicles.map(({ id, ownedVehicleId, updatedAt }) => ({ id, ownedVehicleId, updatedAt }))
    }
  })
  const linked = await tx.ownedVehicle.updateMany({ where: { userId, id: { in: ids } }, data: { productId } })
  if (removed.count !== ids.length || linked.count !== ids.length) {
    throw new ApiError('変換に失敗しました', 409, 'CONFLICT')
  }
}
