import type { Session } from 'next-auth'
import { ApiError } from '@/lib/server/api-errors'
import { findProductDetail, removeProduct } from '../infrastructure/detail'

export async function getProductDetail(id: number, session: Session | null) {
  const product = await findProductDetail(id, session)
  if (!product) throw new ApiError('製品が見つかりません', 404, 'NOT_FOUND')
  return product
}

export async function deleteProductAsAdmin(id: number, isAdmin: boolean) {
  if (!isAdmin) throw new ApiError('管理者権限が必要です', 403, 'FORBIDDEN')
  const result = await removeProduct(id)
  if (!result.count) throw new ApiError('製品が見つかりません', 404, 'NOT_FOUND')
}
