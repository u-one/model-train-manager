import { beforeEach, expect, it, vi } from 'vitest'
import { deleteVehicle } from './delete'

const deleteMany = vi.hoisted(() => vi.fn())
vi.mock('@/lib/prisma', () => ({ prisma: { ownedVehicle: { deleteMany } } }))

beforeEach(() => {
  deleteMany.mockReset()
})

it('本人の指定車両だけ削除し、再削除は404にする', async () => {
  deleteMany.mockResolvedValueOnce({ count: 1 }).mockResolvedValueOnce({ count: 0 })
  await deleteVehicle(11, 3)
  await expect(deleteVehicle(11, 3)).rejects.toMatchObject({ status: 404, code: 'NOT_FOUND' })
  expect(deleteMany.mock.calls).toEqual([
    [{ where: { id: 11, userId: 3 } }],
    [{ where: { id: 11, userId: 3 } }]
  ])
})

it('他人の車両には本人条件を適用し、該当なしとして扱う', async () => {
  deleteMany.mockResolvedValueOnce({ count: 0 })
  await expect(deleteVehicle(11, 9)).rejects.toMatchObject({ status: 404, code: 'NOT_FOUND' })
  expect(deleteMany).toHaveBeenLastCalledWith({ where: { id: 11, userId: 9 } })
})
