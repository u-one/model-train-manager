import { beforeEach, expect, it, vi } from 'vitest'
import { createOwnedVehicle, updateOwnedVehicleImageUrls } from './save'

const tx = vi.hoisted(() => ({
  product: { findUnique: vi.fn(), count: vi.fn(), findMany: vi.fn() },
  ownedVehicle: { create: vi.fn() }
}))
const db = vi.hoisted(() => ({
  $transaction: vi.fn((run: (client: typeof tx) => unknown) => run(tx)),
  ownedVehicle: { updateMany: vi.fn() }
}))
vi.mock('@/lib/prisma', () => ({ prisma: db }))

const input = {
  vehicleType: 'PRODUCT', productId: 12, currentStatus: 'NORMAL', storageCondition: 'WITH_CASE'
} as const
const vehicle = {
  id: 3, managementId: 'M-1', currentStatus: 'NORMAL', storageCondition: 'WITH_CASE',
  product: { name: '特急セット' }, purchaseDate: null
}
const product = { type: 'SET', brand: 'KATO', productCode: 'A', setComponents: [{ componentProductId: 44 }] }

beforeEach(() => {
  vi.resetAllMocks()
  tx.product.findUnique.mockResolvedValueOnce({ id: 12 })
  tx.ownedVehicle.create.mockResolvedValueOnce(vehicle)
})

it('親の登録と同じトランザクションでIDと旧品番から重複なく構成車両を登録する', async () => {
  tx.product.findUnique.mockResolvedValueOnce(product)
  tx.product.count.mockResolvedValue(1)
  const products = [{ id: 44 }, { id: 45 }]
  tx.product.findMany.mockResolvedValue(products)
  tx.ownedVehicle.create.mockResolvedValueOnce({ id: 7 }).mockResolvedValueOnce({ id: 8 })

  await expect(createOwnedVehicle(input, 2)).resolves.toEqual({
    vehicle, componentOwnedVehicles: [{ id: 7 }, { id: 8 }]
  })
  expect(db.$transaction).toHaveBeenCalledTimes(1)
  expect(tx.product.findMany.mock.calls[1][0].where).toEqual({ id: { in: [44, 45] } })
  expect(tx.ownedVehicle.create).toHaveBeenCalledTimes(3)
  expect(tx.ownedVehicle.create.mock.calls[1][0].data).toMatchObject({
    userId: 2, parentSetOwnedVehicleId: 3, productId: 44,
    notes: 'セット「特急セット」(管理ID: M-1)の構成車両'
  })
})

it.each(['A', null])('品番が曖昧または空ならIDだけを参照し、子の保存エラーを伝える (%s)', async productCode => {
  tx.product.findUnique.mockResolvedValueOnce({ ...product, productCode })
  tx.product.count.mockResolvedValue(2)
  tx.product.findMany.mockResolvedValue([{ id: 44 }])
  tx.ownedVehicle.create.mockRejectedValueOnce(new Error('component failed'))
  await expect(createOwnedVehicle(input, 2)).rejects.toThrow('component failed')
  expect(tx.product.count).toHaveBeenCalledTimes(productCode ? 1 : 0)
  expect(tx.product.findMany).toHaveBeenCalledTimes(1)
  expect(tx.product.findMany.mock.calls[0][0].where).toEqual({ id: { in: [44] } })
})

it('独立車両は製品照合やセット検索を行わず同時登録する', async () => {
  const independentVehicle = { name: '車両', productCode: 'A-1' }
  await expect(createOwnedVehicle({ ...input, vehicleType: 'INDEPENDENT', independentVehicle }, 2))
    .resolves.toEqual({ vehicle, componentOwnedVehicles: [] })
  expect(tx.product.findUnique).not.toHaveBeenCalled()
  expect(tx.ownedVehicle.create.mock.calls[0][0].data).toMatchObject({
    userId: 2, productId: null, independentVehicle: { create: independentVehicle }
  })
})

it('画像更新は本人の車両だけを対象にし、該当しなければ404にする', async () => {
  db.ownedVehicle.updateMany.mockResolvedValueOnce({ count: 1 }).mockResolvedValueOnce({ count: 0 })
  await expect(updateOwnedVehicleImageUrls(3, [], 2)).resolves.toEqual({ imageUrls: [] })
  await expect(updateOwnedVehicleImageUrls(3, [], 9)).rejects.toMatchObject({ status: 404 })
  expect(db.ownedVehicle.updateMany).toHaveBeenLastCalledWith({
    where: { id: 3, userId: 9 }, data: { imageUrls: [] }
  })
})
