import { prisma } from '@/lib/prisma'

interface ImageTarget {
  entityType: 'product' | 'owned-vehicle'
  entityId: number
  imageUrls: string[]
}

export async function removeReference(target: ImageTarget, url: string, userId: number, isAdmin: boolean) {
  const where = { id: target.entityId, imageUrls: { equals: target.imageUrls } }
  const data = { imageUrls: target.imageUrls.filter(item => item !== url) }
  const result = target.entityType === 'product'
    ? await prisma.product.updateMany({ where: { ...where, ...(!isAdmin && { createdByUserId: userId }) }, data })
    : await prisma.ownedVehicle.updateMany({ where: { ...where, userId }, data })
  return result.count === 1
}

export async function isImageReferenced(url: string) {
  const query = { where: { imageUrls: { has: url } }, select: { id: true } }
  const [product, vehicle] = await Promise.all([
    prisma.product.findFirst(query),
    prisma.ownedVehicle.findFirst(query)
  ])
  return Boolean(product || vehicle)
}
