import 'server-only'
import { prisma } from '@/lib/prisma'
import { productInputToUpdateData, type ProductInput } from '@/lib/contracts/product'
import { ApiError } from '@/lib/server/api-errors'
import { createProductRecord, productResponseInclude, tagWrites } from './create-record'
import { synchronizeSetMembership } from './set-membership'

export async function createProduct(input: ProductInput, userId: number) {
  return prisma.$transaction(async tx => {
    const product = await createProductRecord(tx, input, userId)

    if (input.linkOwnedVehicleId) {
      const ownedVehicle = await tx.ownedVehicle.findFirst({
        where: { id: input.linkOwnedVehicleId, userId },
        select: { id: true }
      })
      if (!ownedVehicle) throw new ApiError('保有車両が見つかりません', 404, 'NOT_FOUND')
      await tx.independentVehicle.deleteMany({ where: { ownedVehicleId: ownedVehicle.id, ownedVehicle: { userId } } })
      await tx.ownedVehicle.update({ where: { id: ownedVehicle.id, userId }, data: { productId: product.id } })
    }

    return product
  })
}

export async function createImportedProduct(input: ProductInput, userId: number) {
  return prisma.$transaction(async tx => {
    const duplicateFilter = input.productCode === null || input.productCode === undefined
      ? { productCode: null }
      : { productCode: { equals: input.productCode, mode: 'insensitive' as const } }
    const duplicates = await tx.product.findMany({
      where: {
        brand: { equals: input.brand, mode: 'insensitive' },
        ...duplicateFilter
      },
      select: { id: true },
      take: 2
    })
    if (duplicates.length > 0) {
      throw new ApiError('同じメーカー・品番の製品が既にあります', 409, 'CONFLICT')
    }
    return createProductRecord(tx, input, userId)
  })
}

export async function updateProduct(productId: number, input: ProductInput) {
  return prisma.$transaction(async tx => {
    const existing = await tx.product.findUnique({
      where: { id: productId },
      select: { id: true, type: true, parentCode: true }
    })
    if (!existing) throw new ApiError('製品が見つかりません', 404, 'NOT_FOUND')

    const product = await tx.product.update({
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
    if (existing.type !== input.type || existing.parentCode !== (input.parentCode || null) || input.setProductIds !== undefined) {
      await synchronizeSetMembership(tx, product.id, input)
    }
    return product
  })
}

export async function linkProductToOwnedVehicle(productId: number, ownedVehicleId: number, userId: number) {
  return prisma.$transaction(async tx => {
    const [product, ownedVehicle] = await Promise.all([
      tx.product.findUnique({ where: { id: productId }, select: { id: true } }),
      tx.ownedVehicle.findFirst({
        where: { id: ownedVehicleId, userId },
        select: { id: true }
      })
    ])
    if (!product || !ownedVehicle) throw new ApiError('製品または保有車両が見つかりません', 404, 'NOT_FOUND')
    await tx.independentVehicle.deleteMany({ where: { ownedVehicleId, ownedVehicle: { userId } } })
    return tx.ownedVehicle.update({ where: { id: ownedVehicleId, userId }, data: { productId } })
  })
}
