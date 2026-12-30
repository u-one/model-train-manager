import { expect, it } from 'vitest'
import { canDeleteStoredImage, imageUrlBelongsToEntity, isLegacyImageUrl } from './image-url'

const product = { entityType: 'product', entityId: 7, imageUrls: [] } as const
const vehicle = { ...product, entityType: 'owned-vehicle' } as const
const blob = 'https://store.public.blob.vercel-storage.com'

it.each(['/uploads/products/7/a%20b.png', blob + '/products/7/photo.png'])(
  '保存済みで未登録の製品画像も対象フォルダ内なら削除できる %s', url => {
    expect(imageUrlBelongsToEntity(url, product)).toBe(true)
    expect(isLegacyImageUrl(url)).toBe(false)
    expect(canDeleteStoredImage(url, product)).toBe(true)
    expect(canDeleteStoredImage(url, vehicle)).toBe(false)
  }
)

it('保有画像の対象は種別と ID の両方が一致した場合に限る', () => {
  const url = '/uploads/owned-vehicles/7/vehicle.jpg'
  expect(canDeleteStoredImage(url, vehicle)).toBe(true)
  expect(canDeleteStoredImage(url, { ...vehicle, entityId: 70 })).toBe(false)
  expect(canDeleteStoredImage(url, product)).toBe(false)
})

it.each(['/uploads/legacy.png', blob + '/legacy.png'])('旧形式は登録済みのURLだけ削除できる %s', url => {
  expect(isLegacyImageUrl(url)).toBe(true)
  expect(canDeleteStoredImage(url, product)).toBe(false)
  expect(canDeleteStoredImage(url, { ...product, imageUrls: [url] })).toBe(true)
})

it.each([
  '/uploads/products/70/a.png', '/uploads/owned-vehicles/7/a.png', '/uploads/products/7/',
  '/uploads/products/7/sub/a.png', '/uploads/products/7/a.png?preview=1', '/uploads/products/7/a.png#image',
  '/uploads/products/7/a%2Fb.png', '/uploads/products/7/a%255Cb.png', '/uploads/products/7/%61.png',
  'https://example.test/products/7/a.png', 'http://store.public.blob.vercel-storage.com/products/7/a.png',
  'https://store.public.blob.vercel-storage.com.example.test/products/7/a.png'
])('登録済みのURLを保持できても削除対象にしない %s', url => {
  const existing = { ...product, imageUrls: [url] }
  expect(imageUrlBelongsToEntity(url, existing)).toBe(true)
  expect(imageUrlBelongsToEntity(url, product)).toBe(false)
  expect(canDeleteStoredImage(url, existing)).toBe(false)
})
