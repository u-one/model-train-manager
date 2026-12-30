import type { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { ApiError } from '@/lib/server/api-errors'

export async function getVehicleDetail(id: number, userId: number) {
  const ownedVehicle = await prisma.ownedVehicle.findFirst({
    where: {
      id,
      userId
    },
    include: {
      product: {
        include: {
          realVehicles: true
        }
      },
      independentVehicle: true,
      maintenanceRecords: {
        orderBy: [{ maintenanceDate: 'desc' }, { id: 'desc' }]
      }
    }
  })

  if (!ownedVehicle) {
    throw new ApiError('保有車両が見つかりません', 404, 'NOT_FOUND')
  }

  let componentOwnedVehicles: Prisma.OwnedVehicleGetPayload<{ include: { product: true } }>[] = []
  if (ownedVehicle.product?.type === 'SET') {
    const legacyComponentProducts = ownedVehicle.product.productCode
      ? await prisma.product.findMany({
          where: {
            type: 'SET_SINGLE',
            brand: { equals: ownedVehicle.product.brand, mode: 'insensitive' },
            parentCode: { equals: ownedVehicle.product.productCode, mode: 'insensitive' }
          },
          select: { id: true }
        })
      : []
    const legacyProductIds = legacyComponentProducts.map(product => product.id)
    const legacyMarker = `セット「${ownedVehicle.product.name}」(管理ID: ${ownedVehicle.managementId})`
    componentOwnedVehicles = await prisma.ownedVehicle.findMany({
      where: {
        userId,
        OR: [
          { parentSetOwnedVehicleId: ownedVehicle.id },
          ...(legacyProductIds.length ? [{
            parentSetOwnedVehicleId: null,
            productId: { in: legacyProductIds },
            notes: { contains: legacyMarker }
          }] : [])
        ]
      },
      include: { product: true },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }]
    })
  }

  return { ...ownedVehicle, componentOwnedVehicles }
}
