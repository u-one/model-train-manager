import { getStorage } from '@/lib/storage'
import { ApiError } from '@/lib/server/api-errors'
import { authorizeImageEntity } from './image-auth'

// 許可される画像形式
const ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif'
]

// 最大ファイルサイズ（5MB）
const MAX_FILE_SIZE = 5 * 1024 * 1024

export async function uploadImage(file: File, entityType: string | null, entityId: string | null) {
  const access = await authorizeImageEntity(entityType, entityId)
  if (!access.ok) {
    throw new ApiError(access.error, access.status, access.code)
  }

  // ファイル形式チェック
  if (!ALLOWED_MIME_TYPES.includes(file.type)) {
    throw new ApiError('許可されていないファイル形式です', 400, 'VALIDATION_ERROR', `許可されている形式: ${ALLOWED_MIME_TYPES.join(', ')}`)
  }

  // ファイルサイズチェック
  if (file.size > MAX_FILE_SIZE) {
    throw new ApiError('ファイルサイズが大きすぎます', 400, 'VALIDATION_ERROR', `最大サイズ: ${MAX_FILE_SIZE / 1024 / 1024}MB`)
  }

  // ファイル名をサニタイズ
  const timestamp = Date.now()
  const originalName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_')
  const pathname = `${access.entityType}s/${access.entityId}/${timestamp}-${originalName}`

  // ストレージにアップロード
  const storage = getStorage()
  const result = await storage.upload(file, {
    pathname,
    access: 'public',
    contentType: file.type,
    cacheControlMaxAge: 31536000, // 1年
    addRandomSuffix: true,
  })
  return { url: result.url, key: result.key, size: result.size }
}
