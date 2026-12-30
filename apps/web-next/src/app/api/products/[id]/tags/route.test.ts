import { NextRequest } from 'next/server'
import { beforeEach, expect, it, vi } from 'vitest'
import { POST, PUT } from './route'

const db = vi.hoisted(() => ({
  auth: vi.fn(), findUnique: vi.fn(), deleteMany: vi.fn(), createMany: vi.fn()
}))
vi.mock('@/lib/server/auth', () => ({ getAuthContext: db.auth }))
vi.mock('@/lib/prisma', () => ({
  prisma: {
    product: { findUnique: db.findUnique },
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
