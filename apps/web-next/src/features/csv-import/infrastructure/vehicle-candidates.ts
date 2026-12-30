import { prisma } from '@/lib/prisma'

export async function loadCandidates(userId: number, managementIds: string[]) {
  const [existingVehicles, products] = await Promise.all([
    prisma.ownedVehicle.findMany({
      where: { userId, managementId: { in: managementIds } },
      select: { managementId: true }
    }),
    prisma.product.findMany({ select: { id: true, brand: true, productCode: true } })
  ])
  const existingManagementIds = new Set(existingVehicles.map(vehicle => vehicle.managementId))
  return { existingManagementIds, products }
}
