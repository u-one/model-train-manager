import type { Prisma } from '@prisma/client'
import type { ProductInput } from '@/lib/contracts/product'
import { ApiError } from '@/lib/server/api-errors'
import { findSets, findSetsByCode, clearParents, addParents } from '../infrastructure/membership'

async function resolveParents(tx: Prisma.TransactionClient, input: ProductInput) {
  if (input.type !== 'SET_SINGLE') return []
  if (input.setProductIds) {
    const sets = await findSets(tx, input.setProductIds)
    if (sets.length !== new Set(input.setProductIds).size) {
      throw new ApiError('指定された親製品がセットではありません', 400, 'VALIDATION_ERROR')
    }
    return sets
  }
  if (!input.parentCode) return []
  const matchingSets = await findSetsByCode(tx, input.brand, input.parentCode)
  if (matchingSets.length > 1) {
    throw new ApiError('親品番に一致するセットが複数あります', 409, 'CONFLICT')
  }
  return matchingSets
}

export async function synchronizeSetMembership(tx: Prisma.TransactionClient, productId: number, input: ProductInput) {
  await clearParents(tx, productId)
  const parents = await resolveParents(tx, input)
  if (!parents.length) return
  await addParents(tx, productId, parents)
}
