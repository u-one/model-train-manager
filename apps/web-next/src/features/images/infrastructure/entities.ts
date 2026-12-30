import { prisma } from '@/lib/prisma'

export function findProductImages(id: number) {
  return prisma.product.findUnique({
    where: { id }, select: { createdByUserId: true, imageUrls: true }
  })
}

export function findVehicleImages(id: number, userId: number) {
  return prisma.ownedVehicle.findUnique({
    where: { id, userId }, select: { userId: true, imageUrls: true }
  })
}

export async function findImageEntities(urls: string[]) {
  const [products, ownedVehicles] = await Promise.all([
    prisma.product.findMany({
      where: { imageUrls: { hasSome: urls } },
      select: { id: true }
    }),
    prisma.ownedVehicle.findMany({
      where: { imageUrls: { hasSome: urls } },
      select: { id: true }
    })
  ])

  return [
    ...products.map(product => ({ type: 'product' as const, id: product.id })),
    ...ownedVehicles.map(vehicle => ({ type: 'owned-vehicle' as const, id: vehicle.id }))
  ]
}

// 本人分が見つからないときだけ、403 と 404 の判定に必要な存在確認を行う。
export function findVehicleId(id: number) {
  return prisma.ownedVehicle.findUnique({ where: { id }, select: { id: true } })
}
