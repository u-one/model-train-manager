import { beforeEach, expect, it, vi } from 'vitest'
import { authorizeImageEntity, imageUrlBelongsToEntity } from './image-auth'

const mocks = vi.hoisted(() => ({ auth: vi.fn(), product: vi.fn(), vehicle: vi.fn() }))
vi.mock('@/lib/server/auth', () => ({ getAuthContext: mocks.auth }))
vi.mock('@/lib/prisma', () => ({
  prisma: { product: { findUnique: mocks.product }, ownedVehicle: { findUnique: mocks.vehicle } }
}))

const owner = { session: { user: { email: 'owner@example.test' } }, user: { id: 1 }, isAdmin: false }

beforeEach(() => {
  vi.resetAllMocks()
  mocks.auth.mockResolvedValue(owner)
})

it.each([
  [null, '2'], ['product', null], ['product', '1.2'], ['product', '0'], ['owned-vehicle', '9007199254740992']
])('種別・IDが不正なら検索前に拒否する (%s, %s)', async (type, id) => {
  expect(await authorizeImageEntity(type, id)).toMatchObject({ ok: false, status: 400, code: 'VALIDATION_ERROR' })
  expect(mocks.product).not.toHaveBeenCalled()
  expect(mocks.vehicle).not.toHaveBeenCalled()
})

it('未認証とユーザー未登録を区別し、製品を検索しない', async () => {
  mocks.auth.mockResolvedValueOnce({ session: null }).mockResolvedValueOnce({ ...owner, user: null })
  expect(await authorizeImageEntity('product', '2')).toMatchObject({ status: 401 })
  expect(await authorizeImageEntity('product', '2')).toMatchObject({ status: 404 })
  expect(mocks.product).not.toHaveBeenCalled()
})

it('製品の作成者と管理者だけが画像を変更できる', async () => {
  const imageUrls = ['/uploads/products/2/photo.png']
  mocks.product.mockResolvedValueOnce({ createdByUserId: 1, imageUrls }).mockResolvedValue({ createdByUserId: 3, imageUrls })
  const allowed = { ok: true, entityType: 'product', entityId: 2, imageUrls }
  expect(await authorizeImageEntity('product', '2')).toEqual(allowed)
  expect(await authorizeImageEntity('product', '2')).toMatchObject({ ok: false, status: 403, code: 'FORBIDDEN' })
  mocks.auth.mockResolvedValue({ ...owner, isAdmin: true })
  expect(await authorizeImageEntity('product', '2')).toEqual(allowed)
})

it('製品・保有車両が存在しなければ404を返す', async () => {
  mocks.product.mockResolvedValue(null)
  mocks.vehicle.mockResolvedValue(null)
  expect(await authorizeImageEntity('product', '2')).toMatchObject({ status: 404 })
  expect(await authorizeImageEntity('owned-vehicle', '2')).toMatchObject({ status: 404 })
})

it('登録済みURLと対象フォルダー内のURLのみを受け付ける', () => {
  const entity = { ok: true, entityType: 'product', entityId: 2, imageUrls: ['/legacy.png'] } as const
  const access = { ...entity, imageUrls: [...entity.imageUrls] }
  expect(imageUrlBelongsToEntity('/legacy.png', access)).toBe(true)
  expect(imageUrlBelongsToEntity('/products/2/new.png', access)).toBe(true)
  expect(imageUrlBelongsToEntity('/uploads/products/2/new.png', access)).toBe(true)
  expect(imageUrlBelongsToEntity('/uploads/products/20/new.png', access)).toBe(false)
  expect(imageUrlBelongsToEntity('http://[', access)).toBe(false)
})

it('他人の画像URLは取得せず、存在確認だけで403を返す', async () => {
  mocks.vehicle.mockResolvedValueOnce(null).mockResolvedValueOnce({ id: 2 })
  expect(await authorizeImageEntity('owned-vehicle', '2')).toMatchObject({ status: 403 })
  expect(mocks.vehicle.mock.calls).toEqual([
    [{ where: { id: 2, userId: 1 }, select: { userId: true, imageUrls: true } }],
    [{ where: { id: 2 }, select: { id: true } }]
  ])
})
