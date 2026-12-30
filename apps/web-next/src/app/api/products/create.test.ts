import { NextRequest } from 'next/server'
import { beforeEach, expect, it, vi } from 'vitest'
import { POST } from './route'

const mocks = vi.hoisted(() => ({ auth: vi.fn(), create: vi.fn(), link: vi.fn() }))
vi.mock('@/lib/server/auth', () => ({ getAuthContext: mocks.auth }))
vi.mock('@/features/products/server', () => ({ createProduct: mocks.create }))
vi.mock('@/features/owned-vehicles/links', () => ({ createLinkedProduct: mocks.link }))

const product = { type: 'SINGLE', name: '列車', brand: 'KATO' }

function post(linkOwnedVehicleId?: number) {
  return POST(new NextRequest('http://localhost/api/products', {
    method: 'POST',
    body: JSON.stringify({ ...product, linkOwnedVehicleId })
  }))
}

beforeEach(() => {
  vi.resetAllMocks()
  mocks.auth.mockResolvedValue({ session: { user: { email: 'owner@example.test' } }, user: { id: 7 } })
})

it('保有車両指定なしの製品登録は単独で実行する', async () => {
  mocks.create.mockResolvedValue({ id: 1 })
  const response = await post()
  expect(response.status).toBe(201)
  expect(await response.json()).toEqual({ id: 1 })
  expect(mocks.create).toHaveBeenCalledExactlyOnceWith(product, 7)
  expect(mocks.link).not.toHaveBeenCalled()
})

it('保有車両指定時は紐付け操作に製品・車両ID・本人IDを渡す', async () => {
  mocks.link.mockResolvedValue({ id: 2 })
  const response = await post(3)
  expect(response.status).toBe(201)
  expect(await response.json()).toEqual({ id: 2 })
  expect(mocks.link).toHaveBeenCalledExactlyOnceWith(product, 3, 7)
  expect(mocks.create).not.toHaveBeenCalled()
})

it('未ログイン・不正な車両IDでは登録しない', async () => {
  mocks.auth.mockResolvedValueOnce({})
  expect((await post(3)).status).toBe(401)
  expect((await post(0)).status).toBe(400)
  expect(mocks.create).not.toHaveBeenCalled()
  expect(mocks.link).not.toHaveBeenCalled()
})
