import 'server-only'
import { findProductImages, findVehicleImages, findVehicleId } from '../infrastructure/entities'
import { getAuthContext } from '@/lib/server/auth'

export { imageUrlBelongsToEntity } from '../domain/image-url'

export type ImageEntityType = 'product' | 'owned-vehicle'

export type ImageEntityAccess =
  | {
      ok: true
      entityType: ImageEntityType
      entityId: number
      imageUrls: string[]
    }
  | {
      ok: false
      status: 400 | 401 | 403 | 404
      code: 'VALIDATION_ERROR' | 'UNAUTHENTICATED' | 'FORBIDDEN' | 'NOT_FOUND'
      error: string
    }

export async function authorizeImageEntity(
  entityTypeValue: string | null,
  entityIdValue: string | null
): Promise<ImageEntityAccess> {
  return authorizeWithContext(entityTypeValue, entityIdValue, await getAuthContext())
}

export async function authorizeWithContext(
  entityTypeValue: string | null, entityIdValue: string | null,
  auth: Awaited<ReturnType<typeof getAuthContext>>
): Promise<ImageEntityAccess> {
  if (!auth.session?.user?.email) {
    return { ok: false, status: 401, code: 'UNAUTHENTICATED', error: 'ログインが必要です' }
  }
  if (!auth.user) {
    return { ok: false, status: 404, code: 'NOT_FOUND', error: 'ユーザーが見つかりません' }
  }

  if (entityTypeValue !== 'product' && entityTypeValue !== 'owned-vehicle') {
    return { ok: false, status: 400, code: 'VALIDATION_ERROR', error: 'エンティティ種別が不正です' }
  }

  if (!entityIdValue || !/^\d+$/.test(entityIdValue)) {
    return { ok: false, status: 400, code: 'VALIDATION_ERROR', error: 'エンティティIDが不正です' }
  }

  const entityId = Number(entityIdValue)
  if (!validEntityId(entityId)) {
    return { ok: false, status: 400, code: 'VALIDATION_ERROR', error: 'エンティティIDが不正です' }
  }

  return checkImageOwner(entityTypeValue, entityId, auth.user.id, auth.isAdmin)
}

async function checkImageOwner(
  entityTypeValue: ImageEntityType, entityId: number, userId: number, isAdmin: boolean
): Promise<ImageEntityAccess> {
  if (entityTypeValue === 'product') {
    const product = await findProductImages(entityId)
    if (!product) {
      return { ok: false, status: 404, code: 'NOT_FOUND', error: '製品が見つかりません' }
    }
    if (product.createdByUserId !== userId && !isAdmin) {
      return { ok: false, status: 403, code: 'FORBIDDEN', error: 'この製品の画像を変更する権限がありません' }
    }
    return { ok: true, entityType: entityTypeValue, entityId, imageUrls: product.imageUrls }
  }

  const ownedVehicle = await findVehicleImages(entityId, userId)
  if (!ownedVehicle && !await findVehicleId(entityId)) {
    return { ok: false, status: 404, code: 'NOT_FOUND', error: '保有車両が見つかりません' }
  }
  if (ownedVehicle?.userId !== userId) {
    return { ok: false, status: 403, code: 'FORBIDDEN', error: 'この保有車両の画像を変更する権限がありません' }
  }

  return { ok: true, entityType: entityTypeValue, entityId, imageUrls: ownedVehicle.imageUrls }
}

function validEntityId(id: number) {
  return Number.isSafeInteger(id) && id > 0
}
