import type { Prisma } from '@prisma/client'
import { productInputToCreateData, productInputToUpdateData, type ProductInput } from '@/lib/contracts/product'

export function insertProduct(
  tx: Prisma.TransactionClient,
  input: ProductInput,
  userId: number
) {
  return tx.product.create({
    data: {
      ...productInputToCreateData(input),
      createdByUserId: userId,
      realVehicles: { create: input.realVehicles ?? [] },
      ...(input.tagIds ? { productTags: { create: tagWrites(input.tagIds) } } : {})
    },
    include: productResponseInclude
  })
}

const productResponseInclude = {
  realVehicles: true,
  productTags: { include: { tag: true } },
  _count: { select: { ownedVehicles: true } }
} as const

function tagWrites(tagIds: number[]) {
  return tagIds.map(tagId => ({ tag: { connect: { id: tagId } } }))
}


export function findProductId(tx: Prisma.TransactionClient, id: number) {
  return tx.product.findUnique({ where: { id }, select: { id: true } })
}

export function findProductForUpdate(tx: Prisma.TransactionClient, id: number) {
  return tx.product.findUnique({ where: { id }, select: { id: true, type: true, parentCode: true } })
}

export function updateProductRecord(tx: Prisma.TransactionClient, productId: number, input: ProductInput) {
  return tx.product.update({
    where: { id: productId },
    data: {
      ...productInputToUpdateData(input),
      realVehicles: {
        deleteMany: {},
        create: input.realVehicles ?? []
      },
      ...(input.tagIds === undefined ? {} : {
        productTags: {
          deleteMany: {},
          create: tagWrites(input.tagIds)
        }
      })
    },
    include: productResponseInclude
  })
}
