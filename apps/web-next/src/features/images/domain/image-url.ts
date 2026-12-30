import { decodeStorageKey } from '@/shared/storage/key'

type Entity = {
  entityType: 'product' | 'owned-vehicle'
  entityId: number
  imageUrls: readonly string[]
}

const blobPrefix = /^https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\//i
const localPrefix = '/uploads/'

function storageKey(url: string) {
  const raw = url.startsWith(localPrefix)
    ? url.slice(localPrefix.length)
    : url.replace(blobPrefix, '')
  if (raw === url) return null
  const key = decodeStorageKey(raw)
  if (!key || key.split('/').map(encodeURIComponent).join('/') !== raw) return null
  return key
}

function inEntityFolder(key: string | null, entity: Entity) {
  if (!key) return false
  const parts = key.split('/')
  return parts.length === 3 && parts[0] === entity.entityType + 's' && parts[1] === String(entity.entityId)
}

// 既存のURLをフォームに残せることと、ストレージから削除できることを区別する。
export function imageUrlBelongsToEntity(url: string, entity: Entity) {
  if (entity.imageUrls.includes(url)) return true
  if (url.startsWith('/') && !url.startsWith(localPrefix)) {
    return inEntityFolder(decodeStorageKey(url.slice(1)), entity)
  }
  return inEntityFolder(storageKey(url), entity)
}

export function isLegacyImageUrl(url: string) {
  const key = storageKey(url)
  return !!key && !key.includes('/')
}

export function canDeleteStoredImage(url: string, entity: Entity) {
  return inEntityFolder(storageKey(url), entity) ||
    (isLegacyImageUrl(url) && entity.imageUrls.includes(url))
}
