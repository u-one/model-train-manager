import type { Prisma } from '@prisma/client'
import type { ProductInput } from '@/lib/contracts/product'
import { insertProduct } from '../infrastructure/records'
import { synchronizeSetMembership } from './set-membership'

export async function createProductRecord(
  tx: Prisma.TransactionClient,
  input: ProductInput,
  userId: number
) {
  const product = await insertProduct(tx, input, userId)
  await synchronizeSetMembership(tx, product.id, input)
  return product
}
