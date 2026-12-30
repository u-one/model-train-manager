import { beforeEach, expect, it, vi } from 'vitest'
import { updateOwnedVehicle } from './owned-vehicles'

const tx = vi.hoisted(() => ({
  ownedVehicle: { findFirst: vi.fn(), update: vi.fn(), findUniqueOrThrow: vi.fn() },
  independentVehicle: { deleteMany: vi.fn(), upsert: vi.fn() },
  product: { findUnique: vi.fn() }
}))
vi.mock('@/lib/prisma', () => ({
  prisma: { $transaction: (run: (client: typeof tx) => unknown) => run(tx) }
}))

const input = { vehicleType: 'PRODUCT', productId: 4, currentStatus: 'NORMAL', storageCondition: 'WITH_CASE' } as const
const where = { id: 7, userId: 2 }

beforeEach(() => vi.resetAllMocks())

it('所有者の保有車両が見つからなければ書き込まない', async () => {
  tx.ownedVehicle.findFirst.mockResolvedValue(null)
  await expect(updateOwnedVehicle(7, input, 2)).rejects.toMatchObject({ status: 404 })
  expect(tx.ownedVehicle.findFirst).toHaveBeenCalledWith(expect.objectContaining({ where }))
  expect(tx.ownedVehicle.update).not.toHaveBeenCalled()
  expect(tx.independentVehicle.deleteMany).not.toHaveBeenCalled()
})

it('製品紐付け時の更新・独立車両の削除・再取得をすべて所有者に限定する', async () => {
  tx.ownedVehicle.findFirst.mockResolvedValue(where)
  tx.product.findUnique.mockResolvedValue({ id: 4 })
  await updateOwnedVehicle(7, input, 2)
  expect(tx.ownedVehicle.update).toHaveBeenCalledWith({ where, data: expect.objectContaining({ productId: 4 }) })
  expect(tx.independentVehicle.deleteMany).toHaveBeenCalledWith({
    where: { ownedVehicleId: 7, ownedVehicle: { userId: 2 } }
  })
  expect(tx.ownedVehicle.findUniqueOrThrow).toHaveBeenCalledWith(expect.objectContaining({ where }))
})

it('独立車両の編集では入力した品番を新規・更新の両方に引き継ぐ', async () => {
  tx.ownedVehicle.findFirst.mockResolvedValue(where)
  const independentVehicle = { name: '電車', productCode: 'K-1' }
  await updateOwnedVehicle(7, {
    vehicleType: 'INDEPENDENT', currentStatus: 'NORMAL', storageCondition: 'WITH_CASE', independentVehicle
  }, 2)
  expect(tx.independentVehicle.upsert.mock.calls[0][0]).toMatchObject({
    where: { ownedVehicleId: 7, ownedVehicle: { userId: 2 } },
    create: { ...independentVehicle, ownedVehicle: { connect: where } },
    update: independentVehicle
  })
  expect(tx.independentVehicle.deleteMany).not.toHaveBeenCalled()
})
