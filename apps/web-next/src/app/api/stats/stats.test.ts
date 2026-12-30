// @vitest-environment node
import { beforeEach, expect, it, vi } from 'vitest'
import { GET as personal } from './user/route'
import { GET as summary } from './public/route'

const db = vi.hoisted(() => ({
  auth: vi.fn(), count: vi.fn(), groupBy: vi.fn(), findMany: vi.fn(),
  products: vi.fn(), tags: vi.fn(), total: vi.fn()
}))
vi.mock('@/lib/server/auth', () => ({ getAuthContext: db.auth }))
vi.mock('@/lib/prisma', () => ({ prisma: {
  ownedVehicle: db, product: { findMany: db.products, count: db.total }, tag: { findMany: db.tags }
} }))

beforeEach(() => { vi.resetAllMocks() })

it('公開統計は保有データを参照しない', async () => {
  db.total.mockResolvedValue(2)
  db.products.mockResolvedValue([])
  db.tags.mockResolvedValue([])
  expect(await (await summary()).json()).toEqual({ totalProducts: 2, recentProducts: [], popularTags: [] })
  expect(db.auth).not.toHaveBeenCalled()
  expect(db.findMany).not.toHaveBeenCalled()
})

it('未認証と利用者が見つからない場合を区別する', async () => {
  db.auth.mockResolvedValueOnce({}).mockResolvedValueOnce({ session: { user: { email: 'a@example.org' } } })
  expect((await personal()).status).toBe(401)
  expect((await personal()).status).toBe(404)
  expect(db.count).not.toHaveBeenCalled()
})

it('全クエリを本人に限定し、直近の活動と保有総数を区別する', async () => {
  db.auth.mockResolvedValue({ session: { user: { email: 'a@example.org' } }, user: { id: 9 } })
  db.count.mockResolvedValueOnce(7).mockResolvedValueOnce(2)
  db.groupBy.mockResolvedValue([])
  db.findMany.mockResolvedValue([])
  expect(await (await personal()).json()).toEqual({
    totalOwnedVehicles: 7, ownedVehiclesByStatus: [], recentOwnedVehicles: [], recentActivity: 2
  })
  for (const [query] of [...db.count.mock.calls, ...db.findMany.mock.calls, ...db.groupBy.mock.calls]) {
    expect(query.where.userId).toBe(9)
  }
})
