import { NextRequest } from 'next/server'
import { beforeEach, expect, it, vi } from 'vitest'
import { GET, POST, PUT } from './route'
import { DELETE } from './[tagId]/route'

const db = vi.hoisted(() => ({
  auth: vi.fn(), tag: vi.fn(), create: vi.fn(), findUnique: vi.fn(), deleteMany: vi.fn(), createMany: vi.fn()
}))
vi.mock('@/lib/server/auth', () => ({ getAuthContext: db.auth }))
vi.mock('@/lib/prisma', () => ({
  prisma: {
    product: { findUnique: db.findUnique },
    tag: { findUnique: db.tag },
    productTag: db,
    $transaction: (run: (tx: unknown) => unknown) => run({ productTag: db })
  }
}))

function replace(tagIds: number[]) {
  return PUT(new NextRequest('http://localhost/api/products/4/tags', {
    method: 'PUT', body: JSON.stringify({ tagIds })
  }), { params: Promise.resolve({ id: '4' }) })
}

beforeEach(() => {
  vi.resetAllMocks()
  db.auth.mockResolvedValue({ session: { user: { email: 'owner@example.test' } } })
})

it('未ログイン、タグIDの重複、製品なしでは既存タグを削除しない', async () => {
  db.auth.mockResolvedValueOnce({})
  expect((await replace([])).status).toBe(401)
  const invalid = await replace([7, 7])
  expect(invalid.status).toBe(400)
  expect(await invalid.json()).toMatchObject({ code: 'VALIDATION_ERROR', details: [{ path: ['tagIds'] }] })
  expect((await replace([7])).status).toBe(404)
  expect(db.deleteMany).not.toHaveBeenCalled()
})

it('空配列はすべて解除し、置換時は更新後のタグを返す', async () => {
  const tag = { id: 7, name: '電車' }
  db.findUnique.mockResolvedValueOnce({ id: 4 }).mockResolvedValueOnce({ productTags: [] })
    .mockResolvedValueOnce({ id: 4 }).mockResolvedValueOnce({ productTags: [{ tag }] })
  expect(await (await replace([])).json()).toEqual({ tags: [] })
  expect(db.deleteMany).toHaveBeenCalledExactlyOnceWith({ where: { productId: 4 } })
  expect(db.createMany).not.toHaveBeenCalled()
  expect(await (await replace([7])).json()).toEqual({ tags: [tag] })
  expect(db.createMany).toHaveBeenCalledExactlyOnceWith({
    data: [{ productId: 4, tagId: 7 }], skipDuplicates: true
  })
})

it('追加時はタグID配列を受け付けず、エラー箇所を返す', async () => {
  const response = await POST(new NextRequest('http://localhost/api/products/4/tags', {
    method: 'POST', body: JSON.stringify({ tagIds: [7] })
  }), { params: Promise.resolve({ id: '4' }) })
  expect(response.status).toBe(400)
  expect(await response.json()).toMatchObject({
    code: 'VALIDATION_ERROR', details: expect.arrayContaining([expect.objectContaining({ path: ['tagId'] })])
  })
  expect(db.findUnique).not.toHaveBeenCalled()
})


const url = 'http://localhost/api/products/4/tags'
const params = Promise.resolve({ id: '4', tagId: '7' })

it('タグ一覧はカテゴリ順で取得し、存在しない製品は404にする', async () => {
  const tag = { id: 7, name: '電車' }
  db.findUnique.mockResolvedValueOnce({ productTags: [{ tag }] })
  const request = new NextRequest(url)
  expect(await (await GET(request, { params })).json()).toEqual({ tags: [tag] })
  expect(db.findUnique).toHaveBeenCalledExactlyOnceWith({
    where: { id: 4 },
    include: { productTags: { include: { tag: true }, orderBy: { tag: { category: 'asc' } } } }
  })
  expect((await GET(request, { params })).status).toBe(404)
})

it('製品とタグを確認してから関連付ける', async () => {
  const add = () => POST(new NextRequest(url, {
    method: 'POST', body: JSON.stringify({ tagId: 7 })
  }), { params })
  expect((await add()).status).toBe(404)
  db.findUnique.mockResolvedValue({ id: 4 })
  expect((await add()).status).toBe(404)
  expect(db.create).not.toHaveBeenCalled()
  db.tag.mockResolvedValue({ id: 7 })
  expect((await add()).status).toBe(201)
  expect(db.create).toHaveBeenCalledExactlyOnceWith({ data: { productId: 4, tagId: 7 } })
})

it('指定した製品とタグの関連だけを解除し、未設定なら404にする', async () => {
  const remove = () => DELETE(new NextRequest(url + '/7', { method: 'DELETE' }), { params })
  db.auth.mockResolvedValueOnce({})
  expect((await remove()).status).toBe(401)
  expect(db.deleteMany).not.toHaveBeenCalled()
  db.deleteMany.mockResolvedValueOnce({ count: 0 }).mockResolvedValueOnce({ count: 1 })
  expect((await remove()).status).toBe(404)
  expect((await remove()).status).toBe(200)
  expect(db.deleteMany).toHaveBeenCalledWith({ where: { productId: 4, tagId: 7 } })
})
