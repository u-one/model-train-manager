import type { Prisma } from '@prisma/client'
import { productInputToCreateData, type ProductInput } from '@/lib/contracts/product'
import { synchronizeSetMembership } from './set-membership'

export async function createProductRecord(
  tx: Prisma.TransactionClient,
  input: ProductInput,
  userId: number
) {
  const product = await tx.product.create({
    data: {
      ...productInputToCreateData(input),
      createdByUserId: userId,
      realVehicles: { create: input.realVehicles ?? [] },
      ...(input.tagIds ? { productTags: { create: tagWrites(input.tagIds) } } : {})
    },
    include: productResponseInclude
  })
  await synchronizeSetMembership(tx, product.id, input)
  return product
}

export const productResponseInclude = {
  realVehicles: true,
  productTags: { include: { tag: true } },
  _count: { select: { ownedVehicles: true } }
} as const

export function tagWrites(tagIds: number[]) {
  return tagIds.map(tagId => ({ tag: { connect: { id: tagId } } }))
}
