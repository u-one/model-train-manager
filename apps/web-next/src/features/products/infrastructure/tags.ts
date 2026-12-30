import type { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'

export async function readTags(id: number, byCategory: boolean) {
  const product = await prisma.product.findUnique({
    where: { id },
    include: {
      productTags: {
        include: { tag: true },
        ...(byCategory && { orderBy: { tag: { category: 'asc' as const } } })
      }
    }
  })
  return product?.productTags.map(link => link.tag)
}

export function findProduct(id: number) {
  return prisma.product.findUnique({ where: { id } })
}

export function findTag(id: number) {
  return prisma.tag.findUnique({ where: { id } })
}

export function findProducts(ids: number[]) {
  return prisma.product.findMany({ where: { id: { in: ids } }, select: { id: true } })
}

export function findTags(ids: number[]) {
  return prisma.tag.findMany({ where: { id: { in: ids } }, select: { id: true } })
}

export function insertTag(productId: number, tagId: number) {
  return prisma.productTag.create({ data: { productId, tagId } })
}

export function removeTag(productId: number, tagId: number) {
  return prisma.productTag.deleteMany({ where: { productId, tagId } })
}

export function clearTags(tx: Prisma.TransactionClient, productIds: number[], tagIds?: number[]) {
  return tx.productTag.deleteMany({
    where: {
      productId: productIds.length === 1 ? productIds[0] : { in: productIds },
      ...(tagIds && { tagId: { in: tagIds } })
    }
  })
}

export function insertTags(tx: Prisma.TransactionClient, productIds: number[], tagIds: number[]) {
  return tx.productTag.createMany({
    data: productIds.flatMap(productId => tagIds.map(tagId => ({ productId, tagId }))),
    skipDuplicates: true
  })
}
