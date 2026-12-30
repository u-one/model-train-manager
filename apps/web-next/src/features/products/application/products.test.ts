import { beforeEach, expect, it, vi } from 'vitest'
import { createImportedProduct, createProduct, updateProduct } from './products'
import { createLinkedProduct, linkProductToOwnedVehicle } from '@/features/owned-vehicles/links'

const tx = vi.hoisted(() => ({
  product: { create: vi.fn(), update: vi.fn(), findUnique: vi.fn(), findMany: vi.fn() },
  productSetComponent: { deleteMany: vi.fn(), createMany: vi.fn() },
  ownedVehicle: { findFirst: vi.fn(), update: vi.fn() },
  independentVehicle: { deleteMany: vi.fn() }
}))
vi.mock('@/lib/prisma', () => ({
  prisma: { $transaction: (run: (client: typeof tx) => unknown) => run(tx) }
}))

const input = { brand: 'KATO', name: '列車', productCode: '10-A', type: 'SINGLE' } as const
const product = { ...input, id: 42, parentCode: null }
const realVehicles = [{ vehicleType: '電車' }]
const tags = [{ tag: { connect: { id: 5 } } }]

beforeEach(() => {
  vi.resetAllMocks()
  tx.product.create.mockResolvedValue(product)
  tx.product.update.mockResolvedValue(product)
  tx.product.findUnique.mockResolvedValue(product)
  tx.product.findMany.mockResolvedValue([])
  tx.ownedVehicle.findFirst.mockResolvedValue({ id: 11 })
  tx.ownedVehicle.update.mockResolvedValue({ id: 11, productId: 42 })
})

it('製品登録者・実車・タグを保存し、車両指定なしなら紐付けない', async () => {
  expect(await createProduct({ ...input, realVehicles, tagIds: [5] }, 3)).toEqual(product)
  expect(tx.product.create.mock.calls[0][0].data).toMatchObject({
    ...input, createdByUserId: 3, realVehicles: { create: realVehicles }, productTags: { create: tags }
  })
  expect(tx.ownedVehicle.findFirst).not.toHaveBeenCalled()
  expect(tx.ownedVehicle.update).not.toHaveBeenCalled()
})

it.each(['新規', '既存'])('%s製品の紐付けは、本人の車両だけを検索・更新して独立情報を解除する', async mode => {
  if (mode === '新規') {
    expect(await createLinkedProduct(input, 11, 3)).toEqual(product)
  } else {
    expect(await linkProductToOwnedVehicle(42, 11, 3)).toEqual({ id: 11, productId: 42 })
    expect(tx.product.findUnique).toHaveBeenCalledWith({ where: { id: 42 }, select: { id: true } })
  }
  expect(tx.ownedVehicle.findFirst).toHaveBeenCalledWith({ where: { id: 11, userId: 3 }, select: { id: true } })
  expect(tx.independentVehicle.deleteMany).toHaveBeenCalledWith({
    where: { ownedVehicleId: 11, ownedVehicle: { userId: 3 } }
  })
  expect(tx.ownedVehicle.update).toHaveBeenCalledWith({ where: { id: 11, userId: 3 }, data: { productId: 42 } })
})

it.each(['登録時に他人の車両', '既存製品で他人の車両', '製品なし'])('%sなら404で紐付けを中断する', async reason => {
  if (reason === '製品なし') tx.product.findUnique.mockResolvedValue(null)
  else tx.ownedVehicle.findFirst.mockResolvedValue(null)
  const result = reason === '登録時に他人の車両'
    ? createLinkedProduct(input, 11, 3)
    : linkProductToOwnedVehicle(42, 11, 3)
  await expect(result).rejects.toMatchObject({ status: 404, code: 'NOT_FOUND' })
  expect(tx.independentVehicle.deleteMany).not.toHaveBeenCalled()
  expect(tx.ownedVehicle.update).not.toHaveBeenCalled()
})

it.each([null, undefined, '10-A'])('CSV登録時にメーカー・品番の重複を検査する（品番 %s）', async productCode => {
  await createImportedProduct({ ...input, productCode }, 3)
  expect(tx.product.findMany).toHaveBeenCalledWith(expect.objectContaining({
    where: {
      brand: { equals: 'KATO', mode: 'insensitive' },
      productCode: productCode ? { equals: productCode, mode: 'insensitive' } : null
    }
  }))
  expect(tx.product.create.mock.calls[0][0].data).toMatchObject({
    createdByUserId: 3, productCode: productCode ?? null, realVehicles: { create: [] }
  })
})

it('CSV品番重複なら409を返し書き込みを開始しない', async () => {
  tx.product.findMany.mockResolvedValue([product])
  await expect(createImportedProduct(input, 3)).rejects.toMatchObject({ status: 409, code: 'CONFLICT' })
  expect(tx.product.create).not.toHaveBeenCalled()
})

it('更新対象がなければ404で終了する', async () => {
  tx.product.findUnique.mockResolvedValue(null)
  await expect(updateProduct(42, input)).rejects.toMatchObject({ status: 404, code: 'NOT_FOUND' })
  expect(tx.product.update).not.toHaveBeenCalled()
})

it('更新時にタグと所属を省略すると既存の関連を残す', async () => {
  expect(await updateProduct(42, input)).toEqual(product)
  const { data } = tx.product.update.mock.calls[0][0]
  expect(data).not.toHaveProperty('productTags')
  expect(data.realVehicles).toEqual({ deleteMany: {}, create: [] })
  expect(tx.productSetComponent.deleteMany).not.toHaveBeenCalled()
})

it('種別変更時に実車・タグを置換し、指定した親へ所属させる', async () => {
  tx.product.findMany.mockResolvedValue([{ id: 9 }])
  await updateProduct(42, { ...input, type: 'SET_SINGLE', realVehicles, tagIds: [5], setProductIds: [9] })
  expect(tx.product.update.mock.calls[0][0].data).toMatchObject({
    productTags: { deleteMany: {}, create: tags },
    realVehicles: { deleteMany: {}, create: realVehicles }
  })
  expect(tx.productSetComponent.deleteMany).toHaveBeenCalledWith({ where: { componentProductId: 42 } })
  expect(tx.productSetComponent.createMany).toHaveBeenCalledWith({
    data: [{ setProductId: 9, componentProductId: 42 }], skipDuplicates: true
  })
})

it('種別が同じでも親品番が変われば所属を再照合する', async () => {
  tx.product.findUnique.mockResolvedValue({ ...product, type: 'SET_SINGLE', parentCode: 'P1' })
  await updateProduct(42, { ...input, type: 'SET_SINGLE', parentCode: 'P2' })
  expect(tx.product.findMany.mock.calls[0][0].where.productCode).toEqual({ equals: 'P2', mode: 'insensitive' })
})

it('親品番が同じでも明示した空配列で所属とタグを解除できる', async () => {
  tx.product.findUnique.mockResolvedValue({ ...product, type: 'SET_SINGLE' })
  await updateProduct(42, { ...input, type: 'SET_SINGLE', setProductIds: [], tagIds: [] })
  expect(tx.product.update.mock.calls[0][0].data.productTags).toEqual({ deleteMany: {}, create: [] })
  expect(tx.productSetComponent.deleteMany).toHaveBeenCalledWith({ where: { componentProductId: 42 } })
  expect(tx.productSetComponent.createMany).not.toHaveBeenCalled()
})
