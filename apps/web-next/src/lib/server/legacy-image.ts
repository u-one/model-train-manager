import 'server-only'
import { prisma } from '@/lib/prisma'
import { ApiError } from './api-errors'
import { getAuthContext } from './auth'
import { authorizeImageEntity, imageUrlBelongsToEntity, type ImageEntityType } from './image-auth'

export async function resolveLegacyImage(candidates: Set<string>) {
  let imageToDelete: string | undefined
  const auth = await getAuthContext()
  if (!auth.session?.user?.email) {
    throw new ApiError('ログインが必要です', 401, 'UNAUTHENTICATED')
  }
  if (!auth.user) {
    throw new ApiError('ユーザーが見つかりません', 404, 'NOT_FOUND')
  }
  // 旧クライアント向けに、DBに登録済みの画像URLから対象を特定する。
  const urls = [...candidates]
  const [products, ownedVehicles] = await Promise.all([
    prisma.product.findMany({
      where: { imageUrls: { hasSome: urls } },
      select: { id: true }
    }),
    prisma.ownedVehicle.findMany({
      where: { imageUrls: { hasSome: urls } },
      select: { id: true }
    })
  ])

  const entities: Array<{ type: ImageEntityType; id: number }> = [
    ...products.map(product => ({ type: 'product' as const, id: product.id })),
    ...ownedVehicles.map(vehicle => ({ type: 'owned-vehicle' as const, id: vehicle.id }))
  ]
  if (entities.length === 0) {
    throw new ApiError('画像が見つかりません', 404, 'NOT_FOUND')
  }

  for (const entity of entities) {
    const access = await authorizeImageEntity(entity.type, String(entity.id))
    if (!access.ok) {
      throw new ApiError(access.error, access.status, access.code)
    }
    imageToDelete ??= [...candidates].find(candidate => imageUrlBelongsToEntity(candidate, access))
  }
  return imageToDelete
}
