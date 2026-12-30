// @vitest-environment node
import { NextRequest } from 'next/server'
import { beforeEach, expect, it, vi } from 'vitest'
import { POST } from './route'

const mocks = vi.hoisted(() => ({
  existing: vi.fn(), products: vi.fn(), transaction: vi.fn(), create: vi.fn()
}))
vi.mock('@/lib/prisma', () => ({
  prisma: {
    ownedVehicle: { findMany: mocks.existing }, product: { findMany: mocks.products },
    $transaction: mocks.transaction
  }
}))
vi.mock('@/features/owned-vehicles/server', () => ({ createOwnedVehicleInTransaction: mocks.create }))
vi.mock('@/lib/server/auth', () => ({
  getAuthContext: async () => ({ session: { user: { email: 'owner@example.org' } }, user: { id: 7 } })
}))

function upload(rows: string[]) {
  const header = 'No,分類,系統,,,,形式,メーカー,品番,定価,税抜,税込,店,購入日,ID'
  const body = new FormData()
  body.append('file', new File([[header, ...rows].join('\n')], 'cars.csv', { type: 'text/csv' }))
  return POST(new NextRequest('http://localhost/api/owned-vehicles/import', { method: 'POST', body }))
}

const car = (id: string) => '1,電車,通勤,,,,,,,,,,,2024/1/1,' + id

beforeEach(() => {
  vi.resetAllMocks()
  mocks.existing.mockResolvedValue([])
  mocks.products.mockResolvedValue([])
  mocks.transaction.mockImplementation(run => run({}))
})

it('解析エラーがあれば登録を開始せず、行番号を返す', async () => {
  const response = await upload([car('A'), '不完全'])
  expect(response.status).toBe(400)
  expect((await response.json()).details.skippedRows).toEqual([3])
  expect(mocks.existing).not.toHaveBeenCalled()
  expect(mocks.transaction).not.toHaveBeenCalled()
})

it('本人の既存IDとCSV内の重複を除き、空IDは複数登録できる', async () => {
  mocks.existing.mockResolvedValue([{ managementId: 'A' }])
  const response = await upload(['A', 'B', 'B', '', ''].map(car))
  expect(mocks.existing).toHaveBeenCalledWith(expect.objectContaining({
    where: { userId: 7, managementId: { in: ['A', 'B'] } }
  }))
  expect((await response.json()).results).toMatchObject({
    totalRows: 5, successCount: 3, independentCount: 3, linkedCount: 0, errorCount: 2
  })
  expect(mocks.create).toHaveBeenCalledTimes(3)
  for (const call of mocks.create.mock.calls) expect(call[2]).toBe(7)
})

it('50件のバッチが失敗しても次のバッチを処理する', async () => {
  mocks.transaction.mockRejectedValueOnce(new Error('rollback'))
  const response = await upload(Array.from({ length: 51 }, (_, i) => car(String(i))))
  const { results } = await response.json()
  expect(results).toMatchObject({
    totalRows: 51, successCount: 1, independentCount: 1, errorCount: 50,
    batches: [{ batch: 1, rowCount: 50, committed: false }, { batch: 2, rowCount: 1, committed: true }]
  })
  expect(results.errors[49]).toContain('行 51:')
  expect(mocks.create).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ managementId: '50' }), 7)
})

it.each([49, 50, 51])('%i件を50件単位で保存し、確定数のみ集計する', async size => {
  const response = await upload(Array.from({ length: size }, (_, i) => car(String(i))))
  const { results } = await response.json()
  expect(results.successCount).toBe(size)
  expect(results.batches.map((batch: { rowCount: number }) => batch.rowCount))
    .toEqual(size === 51 ? [50, 1] : [size])
  expect(mocks.products).toHaveBeenCalledOnce()
  expect(mocks.existing).toHaveBeenCalledOnce()
})
