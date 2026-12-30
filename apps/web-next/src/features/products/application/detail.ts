import type { Session } from 'next-auth'
import { ApiError } from '@/lib/server/api-errors'
import { findProductDetail } from '../infrastructure/detail'

export async function getProductDetail(id: number, session: Session | null) {
  const product = await findProductDetail(id, session)
  if (!product) throw new ApiError('製品が見つかりません', 404, 'NOT_FOUND')
  return product
}
