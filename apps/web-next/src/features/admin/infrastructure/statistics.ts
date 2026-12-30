import { prisma } from '@/lib/prisma'

export async function countAdminStats(since: Date) {
  const recent = { where: { createdAt: { gte: since } } }
  const [totalProducts, totalOwnedVehicles, totalUsers, products, vehicles, activeUsers, totalTags, taggedProducts] =
    await Promise.all([
      prisma.product.count(),
      prisma.ownedVehicle.count(),
      prisma.user.count(),
      prisma.product.count(recent),
      prisma.ownedVehicle.count(recent),
      prisma.user.count({ where: { ownedVehicles: { some: {} } } }),
      prisma.tag.count(),
      prisma.product.count({ where: { productTags: { some: {} } } })
    ])

  return {
    totalProducts, totalOwnedVehicles, totalUsers, recentImports: products + vehicles,
    activeUsers, totalTags, taggedProducts
  }
}
