import { NextRequest } from 'next/server'
import { beforeEach, expect, it, vi } from 'vitest'
import { GET as parents } from './[id]/parent-sets/route'
import { GET as components } from './[id]/set-components/route'

const db = vi.hoisted(() => ({
  product: { findUnique: vi.fn(), findMany: vi.fn() },
  productSetComponent: { findMany: vi.fn() }
}))
vi.mock('@/lib/prisma', () => ({ prisma: db }))
vi.mock('@/lib/server/auth', () => ({ getAuthSession: async () => ({ user: { id: '7' } }) }))

const request = new NextRequest('http://localhost/api/products/2')
const params = Promise.resolve({ id: '2' })
const include = { realVehicles: true, _count: { select: { ownedVehicles: { where: { userId: 7 } } } } }
const brand = { equals: 'ABC', mode: 'insensitive' }

beforeEach(() => vi.clearAllMocks())

it('同じメーカーと品番のセット単品を探し、IDと旧品番の親を重複なく返す', async () => {
  db.product.findUnique.mockResolvedValue({ type: 'SINGLE', brand: 'ABC', productCode: '1' })
  db.product.findMany.mockResolvedValueOnce([{ parentCode: 'A' }, { parentCode: 'A' }])
    .mockResolvedValueOnce([{ id: 3 }, { id: 4 }])
  db.productSetComponent.findMany.mockResolvedValue([{ setProduct: { id: 3 } }])
  const response = await parents(request, { params })
  expect(await response.json()).toEqual({ parentSets: [{ id: 3 }, { id: 4 }] })
  expect(db.productSetComponent.findMany).toHaveBeenCalledWith({
    where: { componentProduct: { is: { type: 'SET_SINGLE', brand, productCode: '1' } } },
    include: { setProduct: { include } }
  })
  expect(db.product.findMany).toHaveBeenLastCalledWith({
    where: { type: 'SET', brand, productCode: { in: ['A'] } }, include
  })
})

it('旧品番なしのセット単品はIDで所属を検索する', async () => {
  db.product.findUnique.mockResolvedValue({ type: 'SET_SINGLE', parentCode: null })
  db.productSetComponent.findMany.mockResolvedValue([])
  await parents(request, { params })
  expect(db.productSetComponent.findMany).toHaveBeenCalledWith({
    where: { componentProductId: 2 }, include: { setProduct: { include } }
  })
  expect(db.product.findMany).not.toHaveBeenCalled()
})

it('セット構成車両の保有数にも本人の条件を指定する', async () => {
  db.product.findUnique.mockResolvedValue({ type: 'SET', productCode: null })
  db.product.findMany.mockResolvedValueOnce([])
  const response = await components(request, { params })
  expect(response.status).toBe(200)
  expect(db.product.findMany).toHaveBeenCalledWith(expect.objectContaining({ include }))
})
