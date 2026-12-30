import type { Prisma } from '@prisma/client'

export function findSets(tx: Prisma.TransactionClient, ids: number[]) {
  return tx.product.findMany({
    where: { id: { in: ids }, type: 'SET' },
    select: { id: true }
  })
}

export function findSetsByCode(tx: Prisma.TransactionClient, brand: string, code: string) {
  return tx.product.findMany({
    where: {
      type: 'SET',
      brand: { equals: brand, mode: 'insensitive' },
      productCode: { equals: code, mode: 'insensitive' }
    },
    select: { id: true },
    take: 2
  })
}

export function clearParents(tx: Prisma.TransactionClient, productId: number) {
  return tx.productSetComponent.deleteMany({ where: { componentProductId: productId } })
}

export function addParents(tx: Prisma.TransactionClient, productId: number, parents: { id: number }[]) {
  return tx.productSetComponent.createMany({
    data: parents.map(set => ({ setProductId: set.id, componentProductId: productId })),
    skipDuplicates: true
  })
}
