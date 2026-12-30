import type { Prisma } from '@prisma/client'
import type { OwnedVehicleInput } from '@/lib/contracts/owned-vehicle'
import { ApiError } from '@/lib/server/api-errors'
import { findProductId, matchingProductIds, requireProductMatch } from '@/features/products/matching'

export async function resolveProductId(
  client: Prisma.TransactionClient,
  input: OwnedVehicleInput
): Promise<number | null> {
  if (input.vehicleType !== 'PRODUCT') return null
  if (input.productBrand && input.productCode) {
    const candidates = await matchingProductIds(client, input.productBrand, input.productCode)
    return requireProductMatch(candidates, {
      missing: '一致する製品が見つかりません',
      ambiguous: '一致する製品が複数あります。製品一覧から選択してください'
    }).id
  }
  if (!input.productId) throw new ApiError('製品IDまたはメーカー・品番が必要です', 400, 'VALIDATION_ERROR')
  const product = await findProductId(client, input.productId)
  if (!product) throw new ApiError('製品が見つかりません', 404, 'NOT_FOUND')
  return product.id
}
