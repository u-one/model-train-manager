import { prisma } from '@/lib/prisma'

const recentVehicle = {
  id: true, userId: true, managementId: true, productId: true, purchaseDate: true,
  purchasePriceExcludingTax: true, purchasePriceIncludingTax: true, purchaseStore: true,
  purchaseCondition: true, currentStatus: true, storageCondition: true, maintenanceNotes: true,
  notes: true, imageUrls: true, createdAt: true, updatedAt: true, parentSetOwnedVehicleId: true,
  product: { select: { id: true, name: true, brand: true, productCode: true } },
  independentVehicle: { select: { name: true, brand: true } }
} as const

export async function loadUserStats(userId: number, since: Date) {
  const [totalOwnedVehicles, ownedVehiclesByStatus, recentOwnedVehicles, recentActivity] =
    await Promise.all([
      prisma.ownedVehicle.count({
        where: { userId, product: { OR: [{ type: 'SET_SINGLE' }, { type: 'SINGLE' }] } }
      }),
      prisma.ownedVehicle.groupBy({
        by: ['currentStatus'], where: { userId }, _count: true
      }),
      prisma.ownedVehicle.findMany({
        where: { userId }, take: 5, orderBy: { createdAt: 'desc' }, select: recentVehicle
      }),
      prisma.ownedVehicle.count({
        where: { userId, OR: [{ createdAt: { gte: since } }, { updatedAt: { gte: since } }] }
      })
    ])

  return { totalOwnedVehicles, ownedVehiclesByStatus, recentOwnedVehicles, recentActivity }
}
