import 'server-only'
import { findImageEntities } from '../infrastructure/entities'
import { ApiError } from '@/lib/server/api-errors'
import type { getAuthContext } from '@/lib/server/auth'
import { authorizeWithContext } from './image-auth'

export async function resolveLegacyImage(candidates: Set<string>, auth: Awaited<ReturnType<typeof getAuthContext>>) {
  // 旧クライアント向けに、DBに登録済みの画像URLから対象を特定する。
  const urls = [...candidates]
  const entities = await findImageEntities(urls)

  let target
  for (const entity of entities) {
    const access = await authorizeWithContext(entity.type, String(entity.id), auth)
    if (!access.ok) {
      throw new ApiError(access.error, access.status, access.code)
    }
    target = access
  }
  if (!target) throw new ApiError('画像が見つかりません', 404, 'NOT_FOUND')
  if (entities.length > 1) {
    throw new ApiError('共有画像の削除対象を指定してください', 409, 'CONFLICT')
  }
  return target
}
