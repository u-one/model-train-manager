import { getStorage } from '@/lib/storage'
import { ApiError } from '@/lib/server/api-errors'
import { authorizeImageEntity, imageUrlBelongsToEntity } from './image-auth'
import { resolveLegacyImage } from './legacy-image'

export async function deleteImage(candidates: Set<string>, entityType: string | null, entityId: string | null) {
  let imageToDelete: string | undefined

  if (entityType && entityId) {
    const access = await authorizeImageEntity(entityType, entityId)
    if (!access.ok) {
      throw new ApiError(access.error, access.status, access.code)
    }
    imageToDelete = [...candidates].find(candidate => imageUrlBelongsToEntity(candidate, access))
  } else {
    imageToDelete = await resolveLegacyImage(candidates)
  }

  if (!imageToDelete) {
    throw new ApiError('画像が対象データに登録されていません', 404, 'NOT_FOUND')
  }

  // ストレージから削除
  const storage = getStorage()
  await storage.delete(imageToDelete)
}
