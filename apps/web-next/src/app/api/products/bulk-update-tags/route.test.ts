import { NextRequest } from 'next/server'
import { beforeEach, expect, it, vi } from 'vitest'
import { POST } from './route'

const db = vi.hoisted(() => ({
  auth: vi.fn(), products: vi.fn(), tags: vi.fn(),
  productTag: { deleteMany: vi.fn(), createMany: vi.fn() }
}))
vi.mock('@/lib/server/auth', () => ({ getAuthContext: db.auth }))
vi.mock('@/lib/prisma', () => ({
  prisma: {
    product: { findMany: db.products },
    tag: { findMany: db.tags },
    $transaction: (run: (tx: unknown) => unknown) => run(db)
  }
}))

function update(mode: string, tagIds = [7]) {
  return POST(new NextRequest('http://localhost/api/products/bulk-update-tags', {
    method: 'POST', body: JSON.stringify({ mode, productIds: [2, 3], tagIds })
  }))
}

beforeEach(() => {
  vi.resetAllMocks()
  db.auth.mockResolvedValue({ session: { user: { email: 'owner@example.test' } } })
  db.products.mockResolvedValue([{ id: 2 }, { id: 3 }])
  db.tags.mockResolvedValue([{ id: 7 }])
})

it('未ログイン・重複入力・存在しない製品やタグでは書き込まない', async () => {
  db.auth.mockResolvedValueOnce({})
  expect((await update('replace')).status).toBe(401)
  expect((await update('replace', [7, 7])).status).toBe(400)
  expect(db.products).not.toHaveBeenCalled()
  db.products.mockResolvedValueOnce([])
  expect((await update('replace')).status).toBe(404)
  db.tags.mockResolvedValueOnce([])
  expect((await update('replace')).status).toBe(404)
  expect(db.productTag.deleteMany).not.toHaveBeenCalled()
  expect(db.productTag.createMany).not.toHaveBeenCalled()
})

it.each(['replace', 'add', 'remove'])('%s の対象と件数を維持する', async mode => {
  expect(await (await update(mode)).json()).toEqual({ success: true, updatedCount: 2, totalRequested: 2 })
  if (mode === 'add') expect(db.productTag.deleteMany).not.toHaveBeenCalled()
  else expect(db.productTag.deleteMany).toHaveBeenCalledExactlyOnceWith({
    where: { productId: { in: [2, 3] }, ...(mode === 'remove' && { tagId: { in: [7] } }) }
  })
  if (mode === 'remove') expect(db.productTag.createMany).not.toHaveBeenCalled()
  else expect(db.productTag.createMany).toHaveBeenCalledExactlyOnceWith({
    data: [{ productId: 2, tagId: 7 }, { productId: 3, tagId: 7 }], skipDuplicates: true
  })
})
