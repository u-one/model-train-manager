export function imageUrlBelongsToEntity(
  imageUrl: string,
  entity: { entityType: 'product' | 'owned-vehicle'; entityId: number; imageUrls: string[] }
): boolean {
  if (entity.imageUrls.includes(imageUrl)) {
    return true
  }

  let pathname: string
  try {
    pathname = new URL(imageUrl, 'http://local').pathname.replace(/^\/+/, '')
  } catch {
    return false
  }

  const folder = entity.entityType === 'product' ? 'products' : 'owned-vehicles'
  const entityPath = `${folder}/${entity.entityId}/`
  return pathname.startsWith(entityPath) || pathname.startsWith(`uploads/${entityPath}`)
}
