// @vitest-environment node
import { NextRequest } from 'next/server'
import { beforeEach, expect, it, vi } from 'vitest'
import { DELETE as products } from './products/route'
import { DELETE as vehicles } from './owned-vehicles/route'
import { DELETE as allProducts } from './products/delete-all/route'
import { DELETE as allVehicles } from './owned-vehicles/delete-all/route'
import { DELETE as mine } from '../owned-vehicles/delete-all/route'

const mocks = vi.hoisted(() => ({
  auth: vi.fn(), transaction: vi.fn(),
  tx: {
    product: { deleteMany: vi.fn() }, realVehicle: { deleteMany: vi.fn() },
    maintenanceRecord: { deleteMany: vi.fn() }, ownedVehicle: { deleteMany: vi.fn(), count: vi.fn() }
  }
}))
const { tx, auth, transaction } = mocks
vi.mock('@/lib/server/auth', () => ({ getAuthContext: mocks.auth }))
vi.mock('@/lib/prisma', () => ({ prisma: { $transaction: mocks.transaction } }))

function request(data: unknown) {
  return new NextRequest('http://localhost/api/admin', { method: 'DELETE', body: JSON.stringify(data) })
}

beforeEach(() => {
  vi.resetAllMocks()
  auth.mockResolvedValue({ session: { user: { email: 'a@example.org' } }, user: { id: 7 }, isAdmin: true })
  transaction.mockImplementation(run => run(tx))
  for (const model of Object.values(tx)) model.deleteMany.mockResolvedValue({ count: 2 })
})

it.each([products, vehicles, allProducts, allVehicles])('未認証と権限不足では入力の検証前に拒否する', async remove => {
  auth.mockResolvedValueOnce({ session: null }).mockResolvedValueOnce({
    session: { user: { email: 'a@example.org' } }, isAdmin: false
  })
  expect((await remove(request({}))).status).toBe(401)
  expect((await remove(request({}))).status).toBe(403)
  expect(transaction).not.toHaveBeenCalled()
})

it('重複・空の選択では削除を開始しない', async () => {
  expect((await products(request({ productIds: [2, 2] }))).status).toBe(400)
  expect((await vehicles(request({ ownedVehicleIds: [] }))).status).toBe(400)
  expect(transaction).not.toHaveBeenCalled()
})

it('関連する車両があれば実車も製品も削除しない', async () => {
  tx.ownedVehicle.count.mockResolvedValue(1)
  expect((await products(request({ productIds: [2] }))).status).toBe(409)
  expect(tx.realVehicle.deleteMany).not.toHaveBeenCalled()
  expect(tx.product.deleteMany).not.toHaveBeenCalled()
})

it('選択した車両と整備記録だけを同一トランザクションで削除する', async () => {
  const ids = [2, 4]
  expect((await vehicles(request({ ownedVehicleIds: ids }))).status).toBe(200)
  expect(transaction).toHaveBeenCalledTimes(1)
  expect(tx.maintenanceRecord.deleteMany).toHaveBeenCalledWith({ where: { ownedVehicleId: { in: ids } } })
  expect(tx.ownedVehicle.deleteMany).toHaveBeenCalledWith({ where: { id: { in: ids } } })
})

it('本人向けの全削除では管理者でも全クエリを本人に限定する', async () => {
  expect((await mine()).status).toBe(200)
  expect(tx.maintenanceRecord.deleteMany).toHaveBeenCalledWith({ where: { ownedVehicle: { userId: 7 } } })
  expect(tx.ownedVehicle.deleteMany).toHaveBeenCalledWith({ where: { userId: 7 } })
})

it('管理者の全製品削除では依存データも同じトランザクションで削除する', async () => {
  expect(await (await allProducts()).json()).toMatchObject({
    deletedCount: 2, deletedOwnedVehicles: 2, deletedMaintenanceRecords: 2, deletedRealVehicles: 2
  })
  expect(transaction).toHaveBeenCalledTimes(1)
  for (const model of Object.values(tx)) expect(model.deleteMany).toHaveBeenCalledExactlyOnceWith({})
})
