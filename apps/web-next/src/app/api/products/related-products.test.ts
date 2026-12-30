import { NextRequest } from 'next/server'
import { beforeEach, expect, it, vi } from 'vitest'
import { GET as parents } from './[id]/parent-sets/route'
import { GET as components, POST as addComponent } from './[id]/set-components/route'

const db = vi.hoisted(() => ({
  auth: vi.fn(), createProduct: vi.fn(),
  product: { findUnique: vi.fn(), findMany: vi.fn() },
  productSetComponent: { findMany: vi.fn() }
}))
vi.mock('@/lib/prisma', () => ({ prisma: db }))
vi.mock('@/lib/server/auth', () => ({ getAuthContext: db.auth, getAuthSession: async () => ({ user: { id: '7' } }) }))

vi.mock('@/features/products/application/products', () => ({ createProduct: db.createProduct }))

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

function postComponent(componentData: unknown, id = '2') {
  return addComponent(new NextRequest(request.url, {
    method: 'POST', body: JSON.stringify({ componentData })
  }), { params: Promise.resolve({ id }) })
}

const component = { brand: 'KATO', name: '先頭車' }
const signedIn = { session: { user: { email: 'owner@example.test' } }, user: { id: 7 } }

it('セット構成追加では入力検証よりログインと利用者の存在確認を優先する', async () => {
  db.auth.mockResolvedValueOnce({}).mockResolvedValueOnce({ session: signedIn.session })
  expect((await postComponent({}, '0')).status).toBe(401)
  expect((await postComponent({}, '0')).status).toBe(404)
  expect(db.product.findUnique).not.toHaveBeenCalled()
})

it('構成製品の不正入力はパス付きで返し、登録しない', async () => {
  db.auth.mockResolvedValue(signedIn)
  const response = await postComponent({ ...component, name: '  ' })
  expect(response.status).toBe(400)
  expect(await response.json()).toMatchObject({
    code: 'VALIDATION_ERROR', error: '入力値を確認してください',
    details: [{ path: ['componentData', 'name'] }]
  })
  expect(db.product.findUnique).not.toHaveBeenCalled()
  expect(db.createProduct).not.toHaveBeenCalled()
})

it('所属先がセットの場合のみ、親品番とIDを付けて構成製品を作成する', async () => {
  db.auth.mockResolvedValue(signedIn)
  db.product.findUnique.mockResolvedValueOnce({ type: 'SINGLE' })
    .mockResolvedValueOnce({ type: 'SET', productCode: 'P' })
  db.createProduct.mockResolvedValue({ id: 8 })
  expect((await postComponent(component)).status).toBe(400)
  const response = await postComponent(component)
  expect(response.status).toBe(201)
  expect(await response.json()).toEqual({ id: 8 })
  expect(db.createProduct).toHaveBeenCalledExactlyOnceWith({
    ...component, type: 'SET_SINGLE', setProductIds: [2], parentCode: 'P'
  }, 7)
})
