import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ApiError } from '@/lib/server/api-errors'
import { convertIndependentVehiclesToProducts } from './products'

const m = vi.hoisted(() => ({
  ownedFindMany: vi.fn(),
  ownedUpdateMany: vi.fn(),
  independentDeleteMany: vi.fn(),
  productFindMany: vi.fn(),
  productCreate: vi.fn(),
  setComponentDeleteMany: vi.fn(),
}))

vi.mock('server-only', () => ({}))

vi.mock('@/lib/prisma', () => {
  const tx = {
    product: { findMany: m.productFindMany, create: m.productCreate },
    ownedVehicle: { updateMany: m.ownedUpdateMany },
    independentVehicle: { deleteMany: m.independentDeleteMany },
    productSetComponent: { deleteMany: m.setComponentDeleteMany },
  }
  return {
    prisma: {
      ownedVehicle: { findMany: m.ownedFindMany },
      $transaction: (fn: (t: typeof tx) => unknown) => fn(tx),
    },
  }
})

function vehicle(id: number, independent: Record<string, unknown> | null) {
  return {
    id,
    independentVehicle: independent && { id: id + 10, ownedVehicleId: id, updatedAt: new Date(id), name: `車両${id}`, vehicleType: null, description: null, ...independent },
  }
}

describe('convertIndependentVehiclesToProducts', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    m.ownedUpdateMany.mockImplementation(({ where }) => ({ count: where.id.in.length }))
    m.independentDeleteMany.mockImplementation(({ where }) => ({ count: where.OR.length }))
    m.productCreate.mockResolvedValue({ id: 900 })
    m.setComponentDeleteMany.mockResolvedValue({})
  })

  it('メーカー+品番(大小無視)が同じ独立車両を1製品にまとめる', async () => {
    m.ownedFindMany.mockResolvedValue([
      vehicle(1, { brand: 'KATO', productCode: '10-001', vehicleType: '電車' }),
      vehicle(2, { brand: 'kato', productCode: '10-001' }),
    ])
    m.productFindMany.mockResolvedValue([])

    const result = await convertIndependentVehiclesToProducts([1, 2], 7)

    expect(m.productCreate).toHaveBeenCalledTimes(1)
    expect(m.productCreate.mock.calls[0][0].data.realVehicles).toEqual({ create: [{ vehicleType: '電車' }] })
    expect(m.ownedUpdateMany).toHaveBeenCalledWith({ where: { userId: 7, id: { in: [1, 2] } }, data: { productId: 900 } })
    expect(m.independentDeleteMany).toHaveBeenCalledWith({ where: {
      ownedVehicle: { userId: 7 },
      OR: [
        { id: 11, ownedVehicleId: 1, updatedAt: new Date(1) },
        { id: 12, ownedVehicleId: 2, updatedAt: new Date(2) }
      ]
    } })
    expect(result).toEqual({ createdProductCount: 1, linkedExistingProductCount: 0, convertedVehicleCount: 2, skipped: [] })
  })

  it('車種が未指定なら実車情報を作成しない', async () => {
    m.ownedFindMany.mockResolvedValue([vehicle(1, { brand: 'KATO', productCode: '10-001' })])
    m.productFindMany.mockResolvedValue([])

    const result = await convertIndependentVehiclesToProducts([1], 7)

    expect(result.createdProductCount).toBe(1)
    expect(m.productCreate.mock.calls[0][0].data.realVehicles).toEqual({ create: [] })
  })

  it('既存製品が1件ならそれに紐付け、新規作成しない', async () => {
    m.ownedFindMany.mockResolvedValue([vehicle(1, { brand: 'KATO', productCode: '10-001' })])
    m.productFindMany.mockResolvedValue([{ id: 55 }])

    const result = await convertIndependentVehiclesToProducts([1], 7)

    expect(m.productCreate).not.toHaveBeenCalled()
    expect(m.ownedUpdateMany).toHaveBeenCalledWith({ where: { userId: 7, id: { in: [1] } }, data: { productId: 55 } })
    expect(result.linkedExistingProductCount).toBe(1)
  })

  it('既存製品が複数ならスキップして理由を返す', async () => {
    m.ownedFindMany.mockResolvedValue([vehicle(1, { brand: 'KATO', productCode: '10-001' })])
    m.productFindMany.mockResolvedValue([{ id: 55 }, { id: 56 }])

    const result = await convertIndependentVehiclesToProducts([1], 7)

    expect(m.ownedUpdateMany).not.toHaveBeenCalled()
    expect(result.convertedVehicleCount).toBe(0)
    expect(result.skipped).toEqual([{ ownedVehicleId: 1, reason: '同じメーカー・品番の製品が複数あります' }])
  })

  it('独立車両でない・メーカー/品番が未設定の車両はスキップする', async () => {
    m.ownedFindMany.mockResolvedValue([
      vehicle(1, null),
      vehicle(2, { brand: 'KATO', productCode: null }),
    ])

    const result = await convertIndependentVehiclesToProducts([1, 2], 7)

    expect(m.productCreate).not.toHaveBeenCalled()
    expect(result.skipped.map(s => s.ownedVehicleId)).toEqual([1, 2])
  })

  it('他ユーザーの車両など一部が見つからなければ404', async () => {
    m.ownedFindMany.mockResolvedValue([vehicle(1, { brand: 'KATO', productCode: 'A' })])

    await expect(convertIndependentVehiclesToProducts([1, 2], 7)).rejects.toBeInstanceOf(ApiError)
    expect(m.ownedFindMany).toHaveBeenCalledWith(expect.objectContaining({ where: { userId: 7, id: { in: [1, 2] } } }))
  })

  it('変換途中で対象が変わったグループを成功数に含めない', async () => {
    m.ownedFindMany.mockResolvedValue([vehicle(1, { brand: 'KATO', productCode: '01' })])
    m.productFindMany.mockResolvedValue([{ id: 55 }])
    m.independentDeleteMany.mockResolvedValueOnce({ count: 0 })
    const result = await convertIndependentVehiclesToProducts([1], 7)
    expect(result.convertedVehicleCount).toBe(0)
    expect(result.skipped).toEqual([{ ownedVehicleId: 1, reason: '変換に失敗しました' }])
  })
})

it('予期しないDBエラーの詳細はログにだけ残し、次のグループは変換する', async () => {
  const error = new Error('DB unavailable')
  const log = vi.spyOn(console, 'error').mockImplementation(() => {})
  try {
    m.ownedFindMany.mockResolvedValueOnce([
      vehicle(1, { brand: 'KATO', productCode: 'A' }),
      vehicle(2, { brand: 'KATO', productCode: 'A' }),
      vehicle(3, { brand: 'KATO', productCode: 'B' })
    ])
    m.productFindMany.mockRejectedValueOnce(error).mockResolvedValueOnce([{ id: 55 }])
    m.independentDeleteMany.mockResolvedValueOnce({ count: 1 })
    m.ownedUpdateMany.mockResolvedValueOnce({ count: 1 })
    const result = await convertIndependentVehiclesToProducts([1, 2, 3], 7)
    expect(log).toHaveBeenCalledWith('Independent vehicle conversion error:', error)
    expect(result).toEqual({
      createdProductCount: 0, linkedExistingProductCount: 1, convertedVehicleCount: 1,
      skipped: [1, 2].map(ownedVehicleId => ({ ownedVehicleId, reason: '変換に失敗しました' }))
    })
  } finally {
    log.mockRestore()
  }
})
