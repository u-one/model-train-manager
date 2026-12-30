import 'server-only'
import { prisma } from '@/lib/prisma'
import { removeUserVehicles } from './infrastructure/save'

export async function deleteOwnedVehiclesForUser(userId: number) {
  return prisma.$transaction(tx => removeUserVehicles(tx, userId))
}
