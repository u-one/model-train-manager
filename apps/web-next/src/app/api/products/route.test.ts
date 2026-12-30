import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'
import { GET } from './route'

const { mockFindMany, mockCount, mockUserFindUnique } = vi.hoisted(() => ({
  mockFindMany: vi.fn(),
  mockCount: vi.fn(),
  mockUserFindUnique: vi.fn(),
}))

vi.mock('next-auth', () => ({
  getServerSession: vi.fn().mockResolvedValue(null),
}))

vi.mock('@/lib/auth', () => ({
  authOptions: {},
}))

vi.mock('@/lib/prisma', () => ({
  prisma: {
    product: {
      findMany: mockFindMany,
      count: mockCount,
    },
    user: {
      findUnique: mockUserFindUnique,
    },
  },
}))

function makeRequest(params: Record<string, string> = {}) {
  const url = new URL('http://localhost/api/products')
  Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v))
  return new NextRequest(url.toString())
}

const mockProduct = (overrides = {}) => ({
  id: 1,
  name: 'Test Product',
  brand: 'KATO',
  productCode: '10-001',
  type: 'EC',
  productTags: [],
  realVehicles: [],
  ...overrides,
})

beforeEach(() => {
  vi.clearAllMocks()
  mockFindMany.mockResolvedValue([])
  mockCount.mockResolvedValue(0)
})

describe('GET /api/products レスポンス形式', () => {
  it('製品一覧とページネーションを返す', async () => {
    const products = [mockProduct()]
    mockFindMany.mockResolvedValue(products)
    mockCount.mockResolvedValue(1)

    const res = await GET(makeRequest())
    const data = await res.json()

    expect(res.status).toBe(200)
    expect(data.products).toEqual(products)
    expect(data.pagination).toEqual({ page: 1, limit: 100, total: 1, totalPages: 1 })
  })

  it('デフォルトは page=1, limit=100', async () => {
    await GET(makeRequest())

    expect(mockFindMany).toHaveBeenCalledWith(
      expect.objectContaining({ skip: 0, take: 100 })
    )
  })

  it('page/limit パラメータが反映される', async () => {
    mockCount.mockResolvedValue(50)
    await GET(makeRequest({ page: '2', limit: '10' }))

    expect(mockFindMany).toHaveBeenCalledWith(
      expect.objectContaining({ skip: 10, take: 10 })
    )
  })

  it('totalPages が正しく計算される', async () => {
    mockCount.mockResolvedValue(25)

    const res = await GET(makeRequest({ limit: '10' }))
    const data = await res.json()

    expect(data.pagination.totalPages).toBe(3)
  })
})

describe('GET /api/products WHERE 条件', () => {
  it('brand フィルタが適用される', async () => {
    await GET(makeRequest({ brand: 'KATO' }))

    expect(mockFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          AND: expect.arrayContaining([
            { brand: { equals: 'KATO', mode: 'insensitive' } },
          ]),
        }),
      })
    )
  })

  it('type フィルタが適用される', async () => {
    await GET(makeRequest({ type: 'SINGLE' }))

    expect(mockFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ AND: expect.arrayContaining([{ type: 'SINGLE' }]) }),
      })
    )
  })

  it('excludeSetSingle=true で SET_SINGLE が除外される', async () => {
    await GET(makeRequest({ excludeSetSingle: 'true' }))

    expect(mockFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ AND: expect.arrayContaining([{ type: { not: 'SET_SINGLE' } }]) }),
      })
    )
  })

  it('type が指定された場合 excludeSetSingle は無視される', async () => {
    await GET(makeRequest({ type: 'SINGLE', excludeSetSingle: 'true' }))

    expect(mockFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ AND: expect.arrayContaining([{ type: 'SINGLE' }]) }),
      })
    )
  })

  it('search パラメータで OR 検索が行われる', async () => {
    await GET(makeRequest({ search: 'E231' }))

    expect(mockFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          AND: expect.arrayContaining([{ OR: [
            { name: { contains: 'E231', mode: 'insensitive' } },
            { productCode: { contains: 'E231', mode: 'insensitive' } },
            { description: { contains: 'E231', mode: 'insensitive' } },
          ] }]),
        }),
      })
    )
  })
})

describe('GET /api/products タグフィルタ', () => {
  it('tags=OR でいずれかのタグを持つ製品が取得される', async () => {
    await GET(makeRequest({ tags: '1,2', tag_operator: 'OR' }))

    expect(mockFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          AND: expect.arrayContaining([
            { productTags: { some: { tagId: { in: [1, 2] } } } },
          ]),
        }),
      })
    )
  })

  it('tags=AND で各タグが個別のsome条件としてDBに渡される', async () => {
    await GET(makeRequest({ tags: '1,2', tag_operator: 'AND' }))

    expect(mockFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          AND: expect.arrayContaining([
            { productTags: { some: { tagId: 1 } } },
            { productTags: { some: { tagId: 2 } } },
          ]),
        }),
      })
    )
  })

  it('tags=AND でtotalはDBのカウントをそのまま使う', async () => {
    mockFindMany.mockResolvedValue([mockProduct()])
    mockCount.mockResolvedValue(42)

    const res = await GET(makeRequest({ tags: '1,2', tag_operator: 'AND' }))
    const data = await res.json()

    expect(data.pagination.total).toBe(42)
  })

  it('exclude_tags で指定タグを持つ製品が除外される', async () => {
    await GET(makeRequest({ exclude_tags: '5' }))

    expect(mockFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          AND: expect.arrayContaining([
            { NOT: { productTags: { some: { tagId: { in: [5] } } } } },
          ]),
        }),
      })
    )
  })

  it('no_tags_categories でカテゴリ未設定の製品が絞り込まれる', async () => {
    await GET(makeRequest({ no_tags_categories: 'vehicle_type' }))

    expect(mockFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          AND: expect.arrayContaining([
            { NOT: { productTags: { some: { tag: { category: 'vehicle_type' } } } } },
          ]),
        }),
      })
    )
  })
})

describe('GET /api/products ソート', () => {
  it('sortBy=createdAt でソートされる', async () => {
    await GET(makeRequest({ sortBy: 'createdAt', sortOrder: 'desc' }))

    expect(mockFindMany).toHaveBeenCalledWith(
      expect.objectContaining({ orderBy: [{ createdAt: 'desc' }, { id: 'asc' }] })
    )
  })

  it('sortBy=name でソートされる', async () => {
    await GET(makeRequest({ sortBy: 'name', sortOrder: 'asc' }))

    expect(mockFindMany).toHaveBeenCalledWith(
      expect.objectContaining({ orderBy: [{ name: 'asc' }, { id: 'asc' }] })
    )
  })

  it('sortBy=brandCode でメーカー+品番の複合ソートになる', async () => {
    await GET(makeRequest({ sortBy: 'brandCode', sortOrder: 'asc' }))

    expect(mockFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        orderBy: [{ brand: 'asc' }, { productCode: 'asc' }, { id: 'asc' }],
      })
    )
  })

  it('sortBy=category でタイプ→メーカー→品番の複合ソートになる', async () => {
    await GET(makeRequest({ sortBy: 'category', sortOrder: 'asc' }))

    expect(mockFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        orderBy: [{ type: 'asc' }, { brand: 'asc' }, { productCode: 'asc' }, { id: 'asc' }],
      })
    )
  })
})

describe('GET /api/products ログインユーザー', () => {
  it('ログイン中は _count.ownedVehicles がユーザーID でフィルタされる', async () => {
    const { getServerSession } = await import('next-auth')
    vi.mocked(getServerSession).mockResolvedValueOnce({
      user: { email: 'test@example.com' },
      expires: '',
    })
    mockUserFindUnique.mockResolvedValueOnce({ id: 'user-123' })

    await GET(makeRequest())

    expect(mockFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        include: expect.objectContaining({
          _count: {
            select: {
              ownedVehicles: { where: { userId: 'user-123' } },
            },
          },
        }),
      })
    )
  })

  it('未ログインは _count が含まれない', async () => {
    await GET(makeRequest())

    expect(mockFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        include: expect.objectContaining({ _count: undefined }),
      })
    )
  })
})

describe('GET /api/products エラーハンドリング', () => {
  it('DB エラー時に 500 を返す', async () => {
    mockFindMany.mockRejectedValueOnce(new Error('DB error'))

    const res = await GET(makeRequest())

    expect(res.status).toBe(500)
    const data = await res.json()
    expect(data).toMatchObject({ error: '製品一覧を取得できませんでした', code: 'INTERNAL_ERROR' })
  })

  it('不正な type パラメータで 400 を返す', async () => {
    const res = await GET(makeRequest({ type: 'INVALID_TYPE' }))

    expect(res.status).toBe(400)
    const data = await res.json()
    expect(data).toMatchObject({ error: '入力値を確認してください', code: 'VALIDATION_ERROR' })
  })

  it('不正な sortOrder パラメータで 400 を返す', async () => {
    const res = await GET(makeRequest({ sortOrder: 'random' }))

    expect(res.status).toBe(400)
    const data = await res.json()
    expect(data).toMatchObject({ error: '入力値を確認してください', code: 'VALIDATION_ERROR' })
  })
})
