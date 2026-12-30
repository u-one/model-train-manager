// @vitest-environment node
import { beforeEach, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { POST } from './upload/route'
import { DELETE } from './[key]/route'

const mocks = vi.hoisted(() => ({
  auth: vi.fn(), upload: vi.fn(), delete: vi.fn(), find: vi.fn(), products: vi.fn(), vehicles: vi.fn()
}))
vi.mock('@/lib/server/auth', () => ({ getAuthContext: mocks.auth }))
vi.mock('@/lib/storage', () => ({ getStorage: () => mocks }))
vi.mock('@/lib/prisma', () => ({
  prisma: {
    product: { findUnique: mocks.find, findMany: mocks.products },
    ownedVehicle: { findUnique: mocks.find, findMany: mocks.vehicles }
  }
}))

const url = '/uploads/owned-vehicles/4/test.png'
const params = Promise.resolve({ key: encodeURIComponent(url) })
const endpoint = 'http://localhost/api/images/test.png'

beforeEach(() => {
  vi.resetAllMocks()
  mocks.auth.mockResolvedValue({ session: { user: { email: 'a@example.test' } }, user: { id: 1 }, isAdmin: true })
  mocks.find.mockResolvedValue({ userId: 2, imageUrls: [url] })
})

it('管理者も他人の保有画像をアップロード・削除できない', async () => {
  const body = new FormData()
  body.set('file', new File(['test'], 'test.png', { type: 'image/png' }))
  body.set('entityType', 'owned-vehicle')
  body.set('entityId', '4')
  expect((await POST(new NextRequest(endpoint, { method: 'POST', body }))).status).toBe(403)
  expect((await DELETE(new NextRequest(endpoint + '?entityType=owned-vehicle&entityId=4'), { params })).status).toBe(403)
  expect(mocks.upload).not.toHaveBeenCalled()
  expect(mocks.delete).not.toHaveBeenCalled()
})

it('旧URLを共有する車両の一つでも権限外なら削除しない', async () => {
  mocks.products.mockResolvedValue([])
  mocks.vehicles.mockResolvedValue([{ id: 4 }, { id: 5 }])
  mocks.find.mockResolvedValueOnce({ userId: 1, imageUrls: [url] })
  expect((await DELETE(new NextRequest(endpoint), { params })).status).toBe(403)
  expect(mocks.delete).not.toHaveBeenCalled()
})

it('旧URLの本人所有を確認後、デコードしたURLを一度だけ削除する', async () => {
  mocks.products.mockResolvedValue([])
  mocks.vehicles.mockResolvedValue([{ id: 4 }])
  mocks.find.mockResolvedValue({ userId: 1, imageUrls: [url] })
  expect((await DELETE(new NextRequest(endpoint), { params })).status).toBe(200)
  expect(mocks.delete).toHaveBeenCalledExactlyOnceWith(url)
})

it.each([
  [{ session: null }, 401],
  [{ session: { user: { email: 'a@example.test' } }, user: null }, 404]
] as const)('認証情報が不足する場合は旧URLの検索前に拒否する %j', async (auth, status) => {
  mocks.auth.mockResolvedValue(auth)
  expect((await DELETE(new NextRequest(endpoint), { params })).status).toBe(status)
  expect(mocks.products).not.toHaveBeenCalled()
  expect(mocks.vehicles).not.toHaveBeenCalled()
  expect(mocks.delete).not.toHaveBeenCalled()
})

it('どの製品・車両にも登録されていない旧URLは削除しない', async () => {
  mocks.products.mockResolvedValue([])
  mocks.vehicles.mockResolvedValue([])
  expect((await DELETE(new NextRequest(endpoint), { params })).status).toBe(404)
  expect(mocks.delete).not.toHaveBeenCalled()
})

it('製品に登録された旧URLは管理者が削除できる', async () => {
  mocks.products.mockResolvedValue([{ id: 3 }])
  mocks.vehicles.mockResolvedValue([])
  mocks.find.mockResolvedValue({ createdByUserId: 2, imageUrls: [url] })
  expect((await DELETE(new NextRequest(endpoint), { params })).status).toBe(200)
  expect(mocks.delete).toHaveBeenCalledExactlyOnceWith(url)
})
