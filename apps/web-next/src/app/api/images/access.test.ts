// @vitest-environment node
import { beforeEach, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { POST } from './upload/route'
import { DELETE } from './[key]/route'

const mocks = vi.hoisted(() => ({
  update: vi.fn(), reference: vi.fn(),
  auth: vi.fn(), upload: vi.fn(), delete: vi.fn(), find: vi.fn(), products: vi.fn(), vehicles: vi.fn()
}))
vi.mock('@/lib/server/auth', () => ({ getAuthContext: mocks.auth }))
vi.mock('@/lib/storage', () => ({ getStorage: () => mocks }))
vi.mock('@/lib/prisma', () => ({
  prisma: {
    product: { updateMany: mocks.update, findFirst: mocks.reference, findUnique: mocks.find, findMany: mocks.products },
    ownedVehicle: { updateMany: mocks.update, findFirst: mocks.reference, findUnique: mocks.find, findMany: mocks.vehicles }
  }
}))

const url = '/uploads/owned-vehicles/4/test.png'
const params = Promise.resolve({ key: encodeURIComponent(url) })
const endpoint = 'http://localhost/api/images/test.png'

beforeEach(() => {
  vi.resetAllMocks()
  mocks.update.mockResolvedValue({ count: 1 })
  mocks.auth.mockResolvedValue({ session: { user: { email: 'a@example.test' } }, user: { id: 1 }, isAdmin: true })
  mocks.find.mockResolvedValue({ userId: 2, imageUrls: [url] })
})

function uploadRequest(file?: File, entityType = 'owned-vehicle') {
  const body = new FormData()
  if (file) body.set('file', file)
  body.set('entityType', entityType)
  body.set('entityId', '4')
  return new NextRequest(endpoint, { method: 'POST', body })
}

const maxSize = 5 * 1024 * 1024

it('本人の5MBの画像を車両のフォルダに保存し、URL・キー・サイズを返す', async () => {
  mocks.find.mockResolvedValue({ userId: 1, imageUrls: [] })
  const output = { url, key: 'owned-vehicles/4/test.png', size: maxSize }
  mocks.upload.mockResolvedValue({ ...output, uploadedAt: new Date() })
  const file = new File([new Uint8Array(maxSize)], 'my test.png', { type: 'image/png' })
  const response = await POST(uploadRequest(file))
  expect(response.status).toBe(200)
  expect(await response.json()).toEqual(output)
  expect(mocks.upload).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
    size: maxSize, type: 'image/png'
  }), {
    pathname: expect.stringMatching(/^owned-vehicles\/4\/\d+-my_test\.png$/),
    access: 'public', contentType: 'image/png', cacheControlMaxAge: 31536000, addRandomSuffix: true
  })
})

it.each([
  ['ファイルなし', undefined],
  ['対象外の形式', new File(['test'], 'test.txt', { type: 'text/plain' })],
  ['5MB超過', new File([new Uint8Array(maxSize + 1)], 'test.jpg', { type: 'image/jpeg' })]
] as const)('製品画像の入力不備は保存前に拒否する (%s)', async (_, file) => {
  mocks.find.mockResolvedValue({ createdByUserId: 1, imageUrls: [] })
  const response = await POST(uploadRequest(file, 'product'))
  expect(response.status).toBe(400)
  expect(await response.json()).toMatchObject({ code: 'VALIDATION_ERROR' })
  expect(mocks.upload).not.toHaveBeenCalled()
})

it('管理者も他人の保有画像をアップロード・削除できない', async () => {
  const file = new File(['test'], 'test.png', { type: 'image/png' })
  expect((await POST(uploadRequest(file))).status).toBe(403)
  expect((await DELETE(new NextRequest(endpoint + '?entityType=owned-vehicle&entityId=4'), { params })).status).toBe(403)
  expect(mocks.upload).not.toHaveBeenCalled()
  expect(mocks.delete).not.toHaveBeenCalled()
})

it('本人の保有車両IDを指定した削除では旧URL検索をせず、対象外のパスを拒否する', async () => {
  mocks.find.mockResolvedValue({ userId: 1, imageUrls: [] })
  const request = new NextRequest(endpoint + '?entityType=owned-vehicle&entityId=4')
  const other = Promise.resolve({ key: encodeURIComponent('/uploads/owned-vehicles/42/test.png') })
  expect((await DELETE(request, { params: other })).status).toBe(404)
  expect(mocks.delete).not.toHaveBeenCalled()
  const response = await DELETE(request, { params })
  expect(response.status).toBe(200)
  expect(await response.json()).toEqual({ message: 'Image deleted successfully' })
  expect(mocks.delete).toHaveBeenCalledExactlyOnceWith(url)
  expect(mocks.products).not.toHaveBeenCalled()
  expect(mocks.vehicles).not.toHaveBeenCalled()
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
  const key = '/uploads/legacy.png'
  mocks.find.mockResolvedValue({ createdByUserId: 2, imageUrls: [key, '/other.png'] })
  expect((await DELETE(new NextRequest(endpoint), { params: Promise.resolve({ key }) })).status).toBe(200)
  expect(mocks.update).toHaveBeenCalledExactlyOnceWith({
    where: { id: 3, imageUrls: { equals: [key, '/other.png'] } },
    data: { imageUrls: ['/other.png'] }
  })
  expect(mocks.delete).toHaveBeenCalledExactlyOnceWith(key)
})

const remove = () => DELETE(new NextRequest(endpoint + '?entityType=owned-vehicle&entityId=4'), { params })

it('共有画像は指定した車両の参照だけ外し、ファイルを保持する', async () => {
  mocks.find.mockResolvedValue({ userId: 1, imageUrls: [url, '/keep.png', url] })
  mocks.reference.mockResolvedValue({ id: 9 })
  expect((await remove()).status).toBe(200)
  expect(mocks.update).toHaveBeenCalledExactlyOnceWith({
    where: { id: 4, userId: 1, imageUrls: { equals: [url, '/keep.png', url] } },
    data: { imageUrls: ['/keep.png'] }
  })
  expect(mocks.delete).not.toHaveBeenCalled()
})

it('共有画像は全件本人の所有でも対象指定がなければ409', async () => {
  mocks.products.mockResolvedValue([])
  mocks.vehicles.mockResolvedValue([{ id: 4 }, { id: 5 }])
  mocks.find.mockResolvedValue({ userId: 1, imageUrls: [url] })
  expect((await DELETE(new NextRequest(endpoint), { params })).status).toBe(409)
  expect(mocks.update).not.toHaveBeenCalled()
  expect(mocks.delete).not.toHaveBeenCalled()
})

it('同時更新で画像一覧が変わっていれば409で実ファイルを保持する', async () => {
  mocks.find.mockResolvedValue({ userId: 1, imageUrls: [url] })
  mocks.update.mockResolvedValue({ count: 0 })
  expect((await remove()).status).toBe(409)
  expect(mocks.delete).not.toHaveBeenCalled()
})

it('登録済みの別フォルダーのURLは参照のみ削除する', async () => {
  mocks.find.mockResolvedValue({ userId: 1, imageUrls: [url] })
  expect((await DELETE(new NextRequest(endpoint + '?entityType=owned-vehicle&entityId=9'), { params })).status).toBe(200)
  expect(mocks.update).toHaveBeenCalledOnce()
  expect(mocks.delete).not.toHaveBeenCalled()
})

it('登録解除後にストレージ削除が失敗したら警告し、未登録なら失敗を返す', async () => {
  mocks.find.mockResolvedValueOnce({ userId: 1, imageUrls: [url] }).mockResolvedValue({ userId: 1, imageUrls: [] })
  mocks.delete.mockRejectedValue(new Error('offline'))
  const response = await remove()
  expect(response.status).toBe(200)
  expect((await response.json()).warning).toContain('ファイル')
  expect((await remove()).status).toBe(500)
  expect(mocks.update).toHaveBeenCalledOnce()
})

it.each(['../5/a.png', '%252e%252e%252f5/a.png', '..%5c5%5ca.png'])('不正なキー %s は削除できない', async leaf => {
  mocks.find.mockResolvedValue({ userId: 1, imageUrls: [] })
  const request = new NextRequest(endpoint + '?entityType=owned-vehicle&entityId=4')
  const key = '/uploads/owned-vehicles/4/' + leaf
  expect((await DELETE(request, { params: Promise.resolve({ key }) })).status).toBe(404)
  expect(mocks.delete).not.toHaveBeenCalled()
})

it('未登録の製品画像も対象製品の作成者以外の一般利用者は削除できない', async () => {
  mocks.auth.mockResolvedValue({ session: { user: { email: 'b@example.test' } }, user: { id: 2 }, isAdmin: false })
  mocks.find.mockResolvedValue({ createdByUserId: 1, imageUrls: [] })
  const request = new NextRequest(endpoint + '?entityType=product&entityId=3')
  const key = '/uploads/products/3/pending.jpg'
  expect((await DELETE(request, { params: Promise.resolve({ key }) })).status).toBe(403)
  expect(mocks.delete).not.toHaveBeenCalled()
})
