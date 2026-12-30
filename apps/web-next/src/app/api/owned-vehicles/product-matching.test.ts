// @vitest-environment node
import { NextRequest } from 'next/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { prisma } from '@/lib/prisma'
import { resolveProductId } from '@/features/owned-vehicles/server'
import { POST as matchProduct } from './match-product/route'
import { POST as importVehicles } from './import/route'

const mocks = vi.hoisted(() => ({
  products: vi.fn(),
  createVehicle: vi.fn(),
  parse: vi.fn()
}))

vi.mock('@/lib/prisma', () => ({
  prisma: {
    product: { findMany: mocks.products },
    ownedVehicle: { findMany: vi.fn().mockResolvedValue([]) },
    $transaction: (callback: (tx: object) => Promise<void>) => callback({})
  }
}))
vi.mock('@/lib/server/auth', () => ({
  getAuthContext: async () => ({ session: { user: { email: 'test@example.com' } }, user: { id: 7 } })
}))
vi.mock('@/features/csv-import/parser', async importOriginal => ({
  ...await importOriginal<typeof import('@/features/csv-import/parser')>(),
  parseOwnedVehicleCSV: mocks.parse
}))
vi.mock('@/features/owned-vehicles/server', async importOriginal => ({
  ...await importOriginal<typeof import('@/features/owned-vehicles/server')>(),
  createOwnedVehicleInTransaction: mocks.createVehicle
}))

const input = {
  vehicleType: 'PRODUCT', productBrand: 'KATO', productCode: 'A1',
  currentStatus: 'NORMAL', storageCondition: 'WITH_CASE'
} as const

function requestMatch() {
  return matchProduct(new NextRequest('http://localhost/api/owned-vehicles/match-product', {
    method: 'POST', body: JSON.stringify({ brand: input.productBrand, productCode: input.productCode })
  }))
}

describe('保有車両の製品照合', () => {
  beforeEach(() => { vi.clearAllMocks() })

  it.each([
    { candidates: [], status: 404, code: 'NOT_FOUND' },
    { candidates: [{ id: 1 }, { id: 2 }], status: 409, code: 'CONFLICT' }
  ])('照合APIと通常登録は候補が一意でなければ $status を返す', async ({ candidates, status, code }) => {
    mocks.products.mockResolvedValue(candidates)
    const response = await requestMatch()
    expect(response.status).toBe(status)
    expect(await response.json()).toMatchObject({ code })
    await expect(resolveProductId(prisma, input)).rejects.toMatchObject({ status, code })
  })

  it('一意の候補について照合APIは実車情報を含む製品、通常登録はIDを返す', async () => {
    const product = { id: 3, realVehicles: [{ id: 4 }] }
    mocks.products.mockResolvedValue([product])
    expect(await (await requestMatch()).json()).toEqual({ product })
    await expect(resolveProductId(prisma, input)).resolves.toBe(3)
    const query = {
      where: {
        brand: { equals: 'KATO', mode: 'insensitive' },
        productCode: { equals: 'A1', mode: 'insensitive' }
      },
      take: 2
    }
    expect(mocks.products).toHaveBeenNthCalledWith(1, { ...query, include: { realVehicles: true } })
    expect(mocks.products).toHaveBeenNthCalledWith(2, { ...query, select: { id: true } })
  })

  it('CSVでは一意なら紐付け、未登録なら独立登録、複数なら行エラーにする', async () => {
    mocks.products.mockResolvedValue([
      { id: 1, brand: 'a:b', productCode: 'c' },
      { id: 2, brand: 'a', productCode: 'b:c' },
      { id: 3, brand: 'a', productCode: 'x' },
      { id: 4, brand: 'A', productCode: 'X' }
    ])
    mocks.parse.mockReturnValue({
      errors: [],
      data: ['B:C', 'NEW', 'X'].map(productCode => ({
        managementId: productCode, productBrand: 'A', productCode,
        currentStatus: 'NORMAL', storageCondition: 'WITH_CASE'
      }))
    })
    const form = new FormData()
    form.append('file', new File(['csv'], 'vehicles.csv', { type: 'text/csv' }))
    const request = new NextRequest('http://localhost/api/owned-vehicles/import', { method: 'POST', body: form })
    const response = await importVehicles(request)
    expect(response.status).toBe(200)
    expect((await response.json()).results).toMatchObject({
      successCount: 2, linkedCount: 1, independentCount: 1, errorCount: 1,
      errors: [expect.stringContaining('行 4')]
    })
    expect(mocks.products).toHaveBeenCalledTimes(1)
    expect(mocks.createVehicle).toHaveBeenCalledTimes(2)
    expect(mocks.createVehicle).toHaveBeenNthCalledWith(1, expect.anything(),
      expect.objectContaining({ productId: 2, vehicleType: 'PRODUCT' }), 7)
    expect(mocks.createVehicle).toHaveBeenNthCalledWith(2, expect.anything(),
      expect.objectContaining({ vehicleType: 'INDEPENDENT' }), 7)
  })
})
