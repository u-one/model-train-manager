import { prisma } from '@/lib/prisma'
import { findLegacyComponentIds } from './set-components'

export function findVehicleDetail(id: number, userId: number) {
  return prisma.ownedVehicle.findFirst({
    where: { id, userId },
    include: {
      product: { include: { realVehicles: true } },
      independentVehicle: true,
      maintenanceRecords: { orderBy: [{ maintenanceDate: 'desc' }, { id: 'desc' }] }
    }
  })
}

export async function findOwnedComponents(
  id: number, userId: number, product: { brand: string; productCode: string | null }, legacyMarker: string
) {
  const candidates = product.productCode
    ? await findLegacyComponentIds(prisma, product.brand, product.productCode)
    : []
  return prisma.ownedVehicle.findMany({
    where: {
      userId,
      OR: [
        { parentSetOwnedVehicleId: id },
        ...(candidates.length ? [{
          parentSetOwnedVehicleId: null,
          productId: { in: candidates.map(candidate => candidate.id) },
          notes: { contains: legacyMarker }
        }] : [])
      ]
    },
    include: { product: true },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }]
  })
}
