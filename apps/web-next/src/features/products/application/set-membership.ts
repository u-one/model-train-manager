import type { Prisma } from '@prisma/client'
import type { ProductInput } from '@/lib/contracts/product'
import { ApiError } from '@/lib/server/api-errors'

async function resolveParents(tx: Prisma.TransactionClient, input: ProductInput) {
  if (input.type !== 'SET_SINGLE') return []
  if (input.setProductIds) {
    const sets = await tx.product.findMany({
      where: { id: { in: input.setProductIds }, type: 'SET' },
      select: { id: true }
    })
    if (sets.length !== new Set(input.setProductIds).size) {
      throw new ApiError('指定された親製品がセットではありません', 400, 'VALIDATION_ERROR')
    }
    return sets
  }
  if (!input.parentCode) return []
  const matchingSets = await tx.product.findMany({
    where: {
      type: 'SET',
      brand: { equals: input.brand, mode: 'insensitive' },
      productCode: { equals: input.parentCode, mode: 'insensitive' }
    },
    select: { id: true },
    take: 2
  })
  if (matchingSets.length > 1) {
    throw new ApiError('親品番に一致するセットが複数あります', 409, 'CONFLICT')
  }
  return matchingSets
}

export async function synchronizeSetMembership(tx: Prisma.TransactionClient, productId: number, input: ProductInput) {
  await tx.productSetComponent.deleteMany({ where: { componentProductId: productId } })
  const parents = await resolveParents(tx, input)
  if (!parents.length) return
  await tx.productSetComponent.createMany({
    data: parents.map(set => ({ setProductId: set.id, componentProductId: productId })),
    skipDuplicates: true
  })
}
