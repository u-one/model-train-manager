import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'
import { GET, POST } from './route'
import { ApiError } from '@/lib/server/api-errors'

// --- ホイストされたモック関数 ---
const {
  mockOwnedVehicleFindMany,
  mockOwnedVehicleCount,
  mockUserFindUnique,
  mockGetServerSession,
  mockIsAdminUser,
  mockCreateOwnedVehicle,
} = vi.hoisted(() => ({
  mockOwnedVehicleFindMany: vi.fn(),
  mockOwnedVehicleCount: vi.fn(),
  mockUserFindUnique: vi.fn(),
  mockGetServerSession: vi.fn(),
  mockIsAdminUser: vi.fn(),
  mockCreateOwnedVehicle: vi.fn(),
}))

vi.mock('next-auth', () => ({
  getServerSession: mockGetServerSession,
}))

vi.mock('@/lib/auth', () => ({
  authOptions: {},
}))

vi.mock('@/lib/prisma', () => ({
  prisma: {
    $transaction: (run: (tx: unknown) => unknown) => run({
      ownedVehicle: { findMany: mockOwnedVehicleFindMany }
    }),
    ownedVehicle: {
      findMany: mockOwnedVehicleFindMany,
      count: mockOwnedVehicleCount,
    },
    user: {
      findUnique: mockUserFindUnique,
    },
  },
}))

vi.mock('@/lib/admin-auth', async importOriginal => ({
  ...await importOriginal<typeof import('@/lib/admin-auth')>(),
  isAdminUser: mockIsAdminUser,
}))

vi.mock('@/features/owned-vehicles/server', async importOriginal => ({
  ...await importOriginal<typeof import('@/features/owned-vehicles/server')>(),
  createOwnedVehicle: mockCreateOwnedVehicle,
}))

// --- ヘルパー ---

function makeRequest(params: Record<string, string> = {}, method = 'GET') {
  const url = new URL('http://localhost/api/owned-vehicles')
  Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v))
  return new NextRequest(url.toString(), { method })
}

function makePostRequest(body: Record<string, unknown>) {
  return new NextRequest('http://localhost/api/owned-vehicles', {
    method: 'POST',
    body: JSON.stringify(body),
    headers: { 'Content-Type': 'application/json' },
  })
}

const mockUser = { id: 1, email: 'user@example.com', name: 'Test User' }
const mockSession = { user: { email: 'user@example.com' }, expires: '' }

const mockOwnedVehicle = (overrides = {}) => ({
  id: 1,
  userId: 1,
  managementId: 'M001',
  productId: 10,
  purchaseDate: null,
  currentStatus: 'NORMAL',
  storageCondition: 'WITH_CASE',
  notes: null,
  product: null,
  independentVehicle: null,
  maintenanceRecords: [],
  ...overrides,
})

beforeEach(() => {
  vi.clearAllMocks()
  mockGetServerSession.mockResolvedValue(mockSession)
  mockIsAdminUser.mockResolvedValue(false)
  mockUserFindUnique.mockResolvedValue(mockUser)
  mockOwnedVehicleFindMany.mockResolvedValue([])
  mockOwnedVehicleCount.mockResolvedValue(0)
  mockCreateOwnedVehicle.mockResolvedValue({ vehicle: mockOwnedVehicle(), componentOwnedVehicles: [] })
})

describe('GET /api/owned-vehicles 表示順とページ分割', () => {
  it('表示順を決めてから本人の対象ページだけを詳細取得し、順序を復元する', async () => {
    const rows = [10, 2, 1, 3].map(id => mockOwnedVehicle({
      id, independentVehicle: { name: '車両' + id }
    }))
    mockOwnedVehicleFindMany.mockResolvedValueOnce(rows).mockResolvedValueOnce([rows[0], rows[3]])
    const response = await GET(makeRequest({ sortBy: 'name', sortOrder: 'asc', page: '2', limit: '2' }))
    const data = await response.json()
    expect(data.ownedVehicles.map((row: { id: number }) => row.id)).toEqual([3, 10])
    expect(data.pagination).toMatchObject({ total: 4, totalPages: 2 })
    expect(mockOwnedVehicleFindMany.mock.calls[0][0].include).toBeUndefined()
    expect(mockOwnedVehicleFindMany.mock.calls[0][0].where.userId).toBe(1)
    expect(mockOwnedVehicleFindMany.mock.calls[1][0].where).toEqual({ userId: 1, id: { in: [3, 10] } })
    expect(mockOwnedVehicleCount).not.toHaveBeenCalled()
  })

  it.each([
    ['asc', [4, 1, 2, 3]],
    ['desc', [3, 1, 2, 4]],
  ] as const)('同名の製品と独立車両がページをまたいでもID順を保つ (%s)', async (sortOrder, expected) => {
    const rows = [
      mockOwnedVehicle({ id: 2, product: { name: '列車2' } }),
      mockOwnedVehicle({ id: 3, product: { name: '列車10' } }),
      mockOwnedVehicle({ id: 1, productId: null, independentVehicle: { name: '列車2' } }),
      mockOwnedVehicle({ id: 4, productId: null, independentVehicle: { name: '' } }),
    ]
    const ids: number[] = []
    for (const page of ['1', '2', '3']) {
      mockOwnedVehicleFindMany.mockResolvedValueOnce(rows)
      if (page !== '3') {
        mockOwnedVehicleFindMany.mockImplementationOnce(({ where }) =>
          rows.filter(row => where.id.in.includes(row.id)))
      }
      const response = await GET(makeRequest({ sortBy: 'name', sortOrder, page, limit: '2' }))
      const data = await response.json()
      expect(data.pagination).toEqual({ page: Number(page), limit: 2, total: 4, totalPages: 2 })
      ids.push(...data.ownedVehicles.map((row: { id: number }) => row.id))
      expect(ids).toEqual(expected.slice(0, Number(page) * 2))
    }
    expect(mockOwnedVehicleFindMany).toHaveBeenCalledTimes(5)
  })
})

describe('GET /api/owned-vehicles 認証と所有者', () => {
  it.each([
    { user: mockUser, admin: false, include: 'true', owners: [1] },
    { user: { id: 2, email: 'b@example.test' }, admin: false, include: 'true', owners: [2] },
    { user: { id: 3, email: 'admin@example.test' }, admin: true, include: 'false', owners: [3] },
    { user: { id: 3, email: 'admin@example.test' }, admin: true, include: 'true', owners: [1, 2, 3] },
  ])('一覧と件数の所有者条件が一致する ($user.email, include=$include)', async ({ user, admin, include, owners }) => {
    mockGetServerSession.mockResolvedValue({ ...mockSession, user })
    mockUserFindUnique.mockResolvedValue(user)
    mockIsAdminUser.mockResolvedValue(admin)
    const rows = [1, 2, 3].map(id => mockOwnedVehicle({ id, userId: id }))
    const matching = ({ userId }: { userId?: number }) =>
      rows.filter(row => userId === undefined || row.userId === userId)
    mockOwnedVehicleFindMany.mockImplementationOnce(({ where }) => matching(where))
    mockOwnedVehicleCount.mockImplementationOnce(({ where }) => matching(where).length)
    const response = await GET(makeRequest({ includeUserAndProduct: include }))
    const data = await response.json()
    expect(data.ownedVehicles.map((row: { userId: number }) => row.userId)).toEqual(owners)
    expect(data.pagination.total).toBe(owners.length)
  })

  it('未認証時に 401 を返す', async () => {
    mockGetServerSession.mockResolvedValue(null)
    const res = await GET(makeRequest())
    expect(res.status).toBe(401)
    const data = await res.json()
    expect(data).toMatchObject({ error: 'ログインが必要です', code: 'UNAUTHENTICATED' })
  })

  it('ユーザーが見つからない場合に 404 を返す', async () => {
    mockUserFindUnique.mockResolvedValue(null)
    const res = await GET(makeRequest())
    expect(res.status).toBe(404)
    const data = await res.json()
    expect(data).toMatchObject({ error: 'ユーザーが見つかりません', code: 'NOT_FOUND' })
  })
})

describe('GET /api/owned-vehicles レスポンス形式', () => {
  it('保有車両一覧とページネーションを返す', async () => {
    const vehicles = [mockOwnedVehicle()]
    mockOwnedVehicleFindMany.mockResolvedValue(vehicles)
    mockOwnedVehicleCount.mockResolvedValue(1)

    const res = await GET(makeRequest())
    const data = await res.json()

    expect(res.status).toBe(200)
    expect(data.ownedVehicles).toEqual(vehicles)
    expect(data.pagination).toEqual({ page: 1, limit: 100, total: 1, totalPages: 1 })
  })

  it('デフォルトは page=1, limit=100', async () => {
    await GET(makeRequest())

    expect(mockOwnedVehicleFindMany).toHaveBeenCalledWith(
      expect.objectContaining({ skip: 0, take: 100 })
    )
  })

  it('page/limit パラメータが反映される', async () => {
    mockOwnedVehicleCount.mockResolvedValue(50)
    await GET(makeRequest({ page: '2', limit: '10' }))

    expect(mockOwnedVehicleFindMany).toHaveBeenCalledWith(
      expect.objectContaining({ skip: 10, take: 10 })
    )
  })

  it('totalPages が正しく計算される', async () => {
    mockOwnedVehicleCount.mockResolvedValue(25)

    const res = await GET(makeRequest({ limit: '10' }))
    const data = await res.json()

    expect(data.pagination.totalPages).toBe(3)
  })
})

describe('GET /api/owned-vehicles 車両条件', () => {
  it('userId で絞り込まれる', async () => {
    await GET(makeRequest())

    expect(mockOwnedVehicleFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ userId: mockUser.id }),
      })
    )
  })

  it('status フィルタが適用される', async () => {
    await GET(makeRequest({ status: 'NORMAL' }))

    expect(mockOwnedVehicleFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ AND: expect.arrayContaining([{ currentStatus: 'NORMAL' }]) }),
      })
    )
  })

  it('condition フィルタが適用される', async () => {
    await GET(makeRequest({ condition: 'WITH_CASE' }))

    expect(mockOwnedVehicleFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ AND: expect.arrayContaining([{ storageCondition: 'WITH_CASE' }]) }),
      })
    )
  })

  it('isIndependent=true で独立車両のみに絞り込む', async () => {
    await GET(makeRequest({ isIndependent: 'true' }))

    expect(mockOwnedVehicleFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          AND: expect.arrayContaining([{ productId: null }]),
        }),
      })
    )
  })

  it('isIndependent=false で製品リンク済みのみに絞り込む', async () => {
    await GET(makeRequest({ isIndependent: 'false' }))

    expect(mockOwnedVehicleFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          AND: expect.arrayContaining([{ productId: { not: null } }]),
        }),
      })
    )
  })
})

describe('GET /api/owned-vehicles 検索条件', () => {
  it('brand フィルタが OR 条件で適用される', async () => {
    await GET(makeRequest({ brand: 'KATO' }))

    expect(mockOwnedVehicleFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ AND: expect.arrayContaining([
          { OR: [
            { product: { is: { brand: { contains: 'KATO', mode: 'insensitive' } } } },
            { independentVehicle: { is: { brand: { contains: 'KATO', mode: 'insensitive' } } } },
          ] },
        ]) }),
      })
    )
  })

  it('type フィルタが製品に適用される', async () => {
    await GET(makeRequest({ type: 'SINGLE' }))

    expect(mockOwnedVehicleFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          AND: expect.arrayContaining([{ product: { is: { type: 'SINGLE' } } }]),
        }),
      })
    )
  })

  it('search で OR 検索が行われる', async () => {
    await GET(makeRequest({ search: 'E231' }))

    expect(mockOwnedVehicleFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ AND: expect.arrayContaining([{ OR: expect.arrayContaining([
            { managementId: { contains: 'E231', mode: 'insensitive' } },
            { product: { is: { name: { contains: 'E231', mode: 'insensitive' } } } },
            { notes: { contains: 'E231', mode: 'insensitive' } },
          ]) }]) }),
      })
    )
  })
})

describe('GET /api/owned-vehicles タグフィルタ', () => {
  it('tags=OR でいずれかのタグを持つ製品が取得される', async () => {
    await GET(makeRequest({ tags: '1,2', tag_operator: 'OR' }))

    expect(mockOwnedVehicleFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          AND: expect.arrayContaining([
            { product: { is: { productTags: { some: { tagId: { in: [1, 2] } } } } } },
          ]),
        }),
      })
    )
  })

  it('tags=AND ですべてのタグを個別のsome条件で持つ製品が取得される（products-queryと同じ方式）', async () => {
    await GET(makeRequest({ tags: '1,2', tag_operator: 'AND' }))

    // AND検索: 各タグを個別のsome条件にすることで全タグ一致をDBで解決（everyは不正確）
    const call = mockOwnedVehicleFindMany.mock.calls[0][0]
    // where.AND が配列で各タグの some 条件を含む
    expect(call.where.AND).toBeDefined()
    expect(call.where.AND).toEqual(
      expect.arrayContaining([
        { product: { is: { productTags: { some: { tagId: 1 } } } } },
        { product: { is: { productTags: { some: { tagId: 2 } } } } },
      ])
    )
  })
})

describe('GET /api/owned-vehicles ソート', () => {
  it('デフォルトは purchaseDate 降順（nullは最後）', async () => {
    await GET(makeRequest())

    expect(mockOwnedVehicleFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        orderBy: [{ purchaseDate: { sort: 'desc', nulls: 'last' } }, { id: 'asc' }],
      })
    )
  })

  it('sortBy=managementId でソートされる', async () => {
    await GET(makeRequest({ sortBy: 'managementId', sortOrder: 'asc' }))

    expect(mockOwnedVehicleFindMany).toHaveBeenCalledWith(
      expect.objectContaining({ orderBy: [{ managementId: 'asc' }, { id: 'asc' }] })
    )
  })

  it('sortBy=createdAt でソートされる', async () => {
    await GET(makeRequest({ sortBy: 'createdAt', sortOrder: 'asc' }))

    expect(mockOwnedVehicleFindMany).toHaveBeenCalledWith(
      expect.objectContaining({ orderBy: [{ createdAt: 'asc' }, { id: 'asc' }] })
    )
  })
})

describe('GET /api/owned-vehicles 管理者モード', () => {
  it('管理者かつ includeUserAndProduct=true で全ユーザーの車両を返す', async () => {
    mockIsAdminUser.mockResolvedValue(true)
    mockOwnedVehicleFindMany.mockResolvedValue([mockOwnedVehicle()])
    mockOwnedVehicleCount.mockResolvedValue(1)

    const res = await GET(makeRequest({ includeUserAndProduct: 'true' }))
    const data = await res.json()

    expect(res.status).toBe(200)
    // 管理者モードでは userId フィルタなし
    expect(mockOwnedVehicleFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.not.objectContaining({ userId: mockUser.id }),
      })
    )
    expect(data.pagination).toBeDefined()
  })

  it('管理者でも includeUserAndProduct=false なら通常モード', async () => {
    mockIsAdminUser.mockResolvedValue(true)
    await GET(makeRequest({ includeUserAndProduct: 'false' }))

    expect(mockOwnedVehicleFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ userId: mockUser.id }),
      })
    )
  })

  it('管理者モードで search が適用される', async () => {
    mockIsAdminUser.mockResolvedValue(true)
    await GET(makeRequest({ includeUserAndProduct: 'true', search: 'kato' }))

    expect(mockOwnedVehicleFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          OR: expect.arrayContaining([
            { managementId: { contains: 'kato', mode: 'insensitive' } },
          ]),
        }),
      })
    )
  })
})

describe('GET /api/owned-vehicles エラー応答', () => {
  it('DB エラー時に 500 を返す', async () => {
    mockOwnedVehicleFindMany.mockRejectedValueOnce(new Error('DB error'))

    const res = await GET(makeRequest())
    expect(res.status).toBe(500)
    const data = await res.json()
    expect(data).toMatchObject({ error: '保有車両一覧を取得できませんでした', code: 'INTERNAL_ERROR' })
  })
})

describe('POST /api/owned-vehicles 認証と独立車両登録', () => {
  it('未認証時に 401 を返す', async () => {
    mockGetServerSession.mockResolvedValue(null)
    const res = await POST(makePostRequest({}))
    expect(res.status).toBe(401)
  })

  it('ユーザーが見つからない場合に 404 を返す', async () => {
    mockUserFindUnique.mockResolvedValue(null)
    const res = await POST(makePostRequest({}))
    expect(res.status).toBe(404)
  })

  // --- 独立車両作成 ---

  it('vehicleType=INDEPENDENT で独立車両が作成される', async () => {
    const createdVehicle = mockOwnedVehicle({ productId: null })
    mockCreateOwnedVehicle.mockResolvedValue({ vehicle: createdVehicle, componentOwnedVehicles: [] })

    const body = {
      vehicleType: 'INDEPENDENT',
      managementId: 'M001',
      currentStatus: 'NORMAL',
      storageCondition: 'WITH_CASE',
      independentVehicle: { name: 'E231系', brand: 'KATO' },
    }
    const res = await POST(makePostRequest(body))

    expect(res.status).toBe(201)
    expect(mockCreateOwnedVehicle).toHaveBeenCalledWith(expect.objectContaining({
      vehicleType: 'INDEPENDENT',
      independentVehicle: { name: 'E231系', brand: 'KATO' },
    }), mockUser.id)
  })
})

describe('POST /api/owned-vehicles 製品照合', () => {
  it('vehicleType=PRODUCT で製品IDが指定された場合に作成される', async () => {
    const createdVehicle = mockOwnedVehicle()
    mockCreateOwnedVehicle.mockResolvedValue({ vehicle: createdVehicle, componentOwnedVehicles: [] })

    const body = {
      vehicleType: 'PRODUCT',
      managementId: 'M001',
      productId: 10,
      currentStatus: 'NORMAL',
      storageCondition: 'WITH_CASE',
    }
    const res = await POST(makePostRequest(body))

    expect(res.status).toBe(201)
  })

  it('vehicleType=PRODUCT でメーカー・品番指定時は製品検索する', async () => {
    const createdVehicle = mockOwnedVehicle({ productId: 99 })
    mockCreateOwnedVehicle.mockResolvedValue({ vehicle: createdVehicle, componentOwnedVehicles: [] })

    const body = {
      vehicleType: 'PRODUCT',
      managementId: 'M001',
      productBrand: 'KATO',
      productCode: '10-001',
      currentStatus: 'NORMAL',
      storageCondition: 'WITH_CASE',
    }
    const res = await POST(makePostRequest(body))

    expect(res.status).toBe(201)
    expect(mockCreateOwnedVehicle).toHaveBeenCalledWith(expect.objectContaining({
      vehicleType: 'PRODUCT', productBrand: 'KATO', productCode: '10-001',
    }), mockUser.id)
  })

  it('vehicleType=PRODUCT でメーカー・品番検索が失敗した場合に 404 を返す', async () => {
    mockCreateOwnedVehicle.mockRejectedValueOnce(new ApiError('一致する製品が見つかりません', 404, 'NOT_FOUND'))

    const body = {
      vehicleType: 'PRODUCT',
      productBrand: 'UNKNOWN',
      productCode: '99-999',
      managementId: 'M001',
      currentStatus: 'NORMAL',
      storageCondition: 'WITH_CASE',
    }
    const res = await POST(makePostRequest(body))
    expect(res.status).toBe(404)
  })

  it('vehicleType=PRODUCT で製品ID・メーカー品番が未指定の場合に 400 を返す', async () => {
    const body = {
      vehicleType: 'PRODUCT',
      managementId: 'M001',
    }
    const res = await POST(makePostRequest(body))
    expect(res.status).toBe(400)
  })

  // --- 日付バリデーション ---

  it('不正な日付フォーマットで 400 を返す', async () => {
    const body = {
      vehicleType: 'PRODUCT',
      managementId: 'M001',
      productId: 10,
      purchaseDate: 'invalid-date',
    }
    const res = await POST(makePostRequest(body))
    expect(res.status).toBe(400)
  })
})

describe('POST /api/owned-vehicles 登録結果とエラー応答', () => {
  it('セット製品登録時に構成車両が自動登録される', async () => {
    const createdVehicle = mockOwnedVehicle({ productId: 10 })
    const componentVehicles = [mockOwnedVehicle({ id: 2, productId: 11 })]
    mockCreateOwnedVehicle.mockResolvedValue({ vehicle: createdVehicle, componentOwnedVehicles: componentVehicles })

    const body = {
      vehicleType: 'PRODUCT',
      managementId: 'M001',
      productId: 10,
      currentStatus: 'NORMAL',
      storageCondition: 'WITH_CASE',
    }
    const res = await POST(makePostRequest(body))
    const data = await res.json()

    expect(res.status).toBe(201)
    expect(data.componentOwnedVehicles).toHaveLength(1)
    expect(mockCreateOwnedVehicle).toHaveBeenCalled()
  })

  it('構成車両がない場合は componentOwnedVehicles なしで返す', async () => {
    const createdVehicle = mockOwnedVehicle()
    mockCreateOwnedVehicle.mockResolvedValue({ vehicle: createdVehicle, componentOwnedVehicles: [] })

    const body = {
      vehicleType: 'PRODUCT',
      managementId: 'M001',
      productId: 10,
      currentStatus: 'NORMAL',
      storageCondition: 'WITH_CASE',
    }
    const res = await POST(makePostRequest(body))
    const data = await res.json()

    expect(res.status).toBe(201)
    expect(data.componentOwnedVehicles).toBeUndefined()
  })

  // --- エラーハンドリング ---

  it('DB エラー時に 500 を返す', async () => {
    mockCreateOwnedVehicle.mockRejectedValueOnce(new Error('DB error'))

    const body = {
      vehicleType: 'PRODUCT',
      managementId: 'M001',
      productId: 10,
      currentStatus: 'NORMAL',
      storageCondition: 'WITH_CASE',
    }
    const res = await POST(makePostRequest(body))
    expect(res.status).toBe(500)
    const data = await res.json()
    expect(data).toMatchObject({ error: '保有車両を作成できませんでした', code: 'INTERNAL_ERROR' })
  })
})
