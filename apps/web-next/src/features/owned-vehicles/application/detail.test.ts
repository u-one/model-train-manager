import { beforeEach, expect, it, vi } from 'vitest'
import { getVehicleDetail } from './detail'

const db = vi.hoisted(() => ({
  ownedVehicle: { findFirst: vi.fn(), findMany: vi.fn() },
  product: { findMany: vi.fn() }
}))
vi.mock('@/lib/prisma', () => ({ prisma: db }))

const parent = { id: 11, userId: 3, managementId: 'A-11' }
const set = { type: 'SET', brand: 'KATO', productCode: '10-001', name: '通勤セット' }

beforeEach(() => {
  vi.resetAllMocks()
  db.ownedVehicle.findMany.mockResolvedValue([])
  db.product.findMany.mockResolvedValue([])
})

it('本人のIDで詳細を取得できない場合は404で終了し、構成車両を検索しない', async () => {
  db.ownedVehicle.findFirst.mockResolvedValue(null)
  await expect(getVehicleDetail(11, 9)).rejects.toMatchObject({ status: 404, code: 'NOT_FOUND' })
  expect(db.ownedVehicle.findFirst).toHaveBeenCalledWith(expect.objectContaining({
    where: { id: 11, userId: 9 }
  }))
  expect(db.product.findMany).not.toHaveBeenCalled()
  expect(db.ownedVehicle.findMany).not.toHaveBeenCalled()
})

it.each([null, { type: 'SINGLE' }])('独立車両と単品は整備履歴を新しい順で取得し、構成車両は空にする (%j)', async product => {
  const row = { ...parent, product }
  db.ownedVehicle.findFirst.mockResolvedValue(row)
  expect(await getVehicleDetail(11, 3)).toEqual({ ...row, componentOwnedVehicles: [] })
  expect(db.ownedVehicle.findFirst).toHaveBeenCalledWith(expect.objectContaining({
    include: expect.objectContaining({
      maintenanceRecords: { orderBy: [{ maintenanceDate: 'desc' }, { id: 'desc' }] }
    })
  }))
  expect(db.product.findMany).not.toHaveBeenCalled()
  expect(db.ownedVehicle.findMany).not.toHaveBeenCalled()
})

it('本人の構成車両に限り、親ID未設定なら旧品番候補と備考の両方で照合する', async () => {
  const components = [{ id: 12 }, { id: 14 }]
  db.ownedVehicle.findFirst.mockResolvedValue({ ...parent, product: set })
  db.product.findMany.mockResolvedValue([{ id: 41 }, { id: 42 }])
  db.ownedVehicle.findMany.mockResolvedValue(components)

  const result = await getVehicleDetail(11, 3)

  expect(db.product.findMany).toHaveBeenCalledWith(expect.objectContaining({
    where: {
      type: 'SET_SINGLE',
      brand: { equals: 'KATO', mode: 'insensitive' },
      parentCode: { equals: '10-001', mode: 'insensitive' }
    }
  }))
  expect(db.ownedVehicle.findMany).toHaveBeenCalledWith({
    where: {
      userId: 3,
      OR: [
        { parentSetOwnedVehicleId: 11 },
        {
          parentSetOwnedVehicleId: null,
          productId: { in: [41, 42] },
          notes: { contains: 'セット「通勤セット」(管理ID: A-11)' }
        }
      ]
    },
    include: { product: true },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }]
  })
  expect(result.componentOwnedVehicles).toEqual(components)
})

it.each([null, '10-001'])('品番がない場合や旧品番候補がない場合も親IDで検索する (%s)', async productCode => {
  db.ownedVehicle.findFirst.mockResolvedValue({ ...parent, product: { ...set, productCode } })
  await getVehicleDetail(11, 3)
  expect(db.product.findMany).toHaveBeenCalledTimes(productCode ? 1 : 0)
  expect(db.ownedVehicle.findMany).toHaveBeenCalledWith(expect.objectContaining({
    where: { userId: 3, OR: [{ parentSetOwnedVehicleId: 11 }] }
  }))
})
