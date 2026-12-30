import type { Prisma } from '@prisma/client'
import { expect, it, vi } from 'vitest'
import { synchronizeSetMembership } from './set-membership'

function setup(ids: number[]) {
  const createMany = vi.fn()
  const deleteMany = vi.fn()
  const findMany = vi.fn().mockResolvedValue(ids.map(id => ({ id })))
  const tx = { product: { findMany }, productSetComponent: { createMany, deleteMany } }
  return { tx: tx as unknown as Prisma.TransactionClient, createMany, deleteMany, findMany }
}

const child = { type: 'SET_SINGLE', brand: 'KATO', name: '車両', parentCode: 'P' } as const

it('親品番も親IDもない構成製品は既存の所属だけを解除し、親候補を検索しない', async () => {
  const { tx, findMany, deleteMany, createMany } = setup([])
  await synchronizeSetMembership(tx, 1, { ...child, parentCode: null })
  expect(deleteMany).toHaveBeenCalledWith({ where: { componentProductId: 1 } })
  expect(findMany).not.toHaveBeenCalled()
  expect(createMany).not.toHaveBeenCalled()
})

it('親品番は同メーカーのセットだけを最大2件照合する', async () => {
  const { tx, findMany, createMany } = setup([9])
  await synchronizeSetMembership(tx, 1, child)
  expect(findMany).toHaveBeenCalledWith({
    where: { type: 'SET', brand: { equals: 'KATO', mode: 'insensitive' },
      productCode: { equals: 'P', mode: 'insensitive' } },
    select: { id: true }, take: 2
  })
  expect(createMany).toHaveBeenCalledWith({
    data: [{ setProductId: 9, componentProductId: 1 }], skipDuplicates: true
  })
})

it('親なし、明示解除、単品への変更で所属を残さない', async () => {
  const { tx, createMany, deleteMany } = setup([])
  await synchronizeSetMembership(tx, 1, child)
  await synchronizeSetMembership(tx, 1, { ...child, setProductIds: [] })
  await synchronizeSetMembership(tx, 1, { ...child, type: 'SINGLE' })
  expect(createMany).not.toHaveBeenCalled()
  expect(deleteMany).toHaveBeenCalledTimes(3)
})

it('候補が複数なら409、明示した親が不足すれば400で中断する', async () => {
  const { tx, createMany } = setup([2, 3])
  await expect(synchronizeSetMembership(tx, 1, child)).rejects.toMatchObject({ status: 409 })
  await expect(synchronizeSetMembership(tx, 1, { ...child, setProductIds: [2, 3, 4] }))
    .rejects.toMatchObject({ status: 400 })
  expect(createMany).not.toHaveBeenCalled()
})
