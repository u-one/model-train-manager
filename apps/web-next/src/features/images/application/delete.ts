import 'server-only'
import { getStorage } from '@/lib/storage'
import { ApiError } from '@/lib/server/api-errors'
import { getAuthContext } from '@/lib/server/auth'
import { canDeleteStoredImage } from '../domain/image-url'
import { isImageReferenced, removeReference } from '../infrastructure/remove-reference'
import { authorizeWithContext, type ImageEntityAccess } from './image-auth'
import { resolveLegacyImage } from './legacy-image'

export async function deleteImage(candidates: Set<string>, entityType: string | null, entityId: string | null) {
  const auth = await getAuthContext()
  if (!auth.session?.user?.email) throw new ApiError('ログインが必要です', 401, 'UNAUTHENTICATED')
  if (!auth.user) throw new ApiError('ユーザーが見つかりません', 404, 'NOT_FOUND')
  const { target, registered, url } = await resolveTarget(candidates, entityType, entityId, auth)

  // DBの更新競合・失敗時は実ファイルに触れない。
  if (registered && !await removeReference(target, url, auth.user.id, auth.isAdmin)) {
    throw new ApiError('画像が変更されました。再読み込みしてください', 409, 'CONFLICT')
  }
  return deleteFile(url, target, Boolean(registered))
}

async function resolveTarget(
  candidates: Set<string>, entityType: string | null, entityId: string | null,
  auth: Awaited<ReturnType<typeof getAuthContext>>
) {
  const legacy = entityType === null && entityId === null
  const target = legacy
    ? await resolveLegacyImage(candidates, auth)
    : await authorizeWithContext(entityType, entityId, auth)
  if (!target.ok) throw new ApiError(target.error, target.status, target.code)

  const registered = [...candidates].find(url => target.imageUrls.includes(url))
  const url = registered ?? (!legacy && [...candidates].find(item => canDeleteStoredImage(item, target)))
  if (!url) throw new ApiError('画像が見つかりません', 404, 'NOT_FOUND')
  return { target, registered, url }
}

async function deleteFile(url: string, target: Extract<ImageEntityAccess, { ok: true }>, registered: boolean) {
  try {
    if (canDeleteStoredImage(url, target) && !await isImageReferenced(url)) {
      await getStorage().delete(url)
    }
  } catch (error) {
    if (!registered) throw error
    console.error('画像の参照解除後にファイル削除に失敗しました', error)
    return { warning: '画像の登録を解除しましたが、ファイルの削除に失敗しました' }
  }
  return { message: 'Image deleted successfully' }
}
