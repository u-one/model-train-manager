// @vitest-environment node
import { beforeEach, expect, it, vi } from 'vitest'
import { GET as users } from './users/route'
import { GET as stats } from './stats/route'

const db = vi.hoisted(() => ({
  auth: vi.fn(), findMany: vi.fn(), products: vi.fn(), vehicles: vi.fn(), users: vi.fn(), tags: vi.fn()
}))
vi.mock('@/lib/server/auth', () => ({ getAuthContext: db.auth }))
vi.mock('@/lib/prisma', () => ({ prisma: {
  user: { findMany: db.findMany, count: db.users }, product: { count: db.products },
  ownedVehicle: { count: db.vehicles }, tag: { count: db.tags }
} }))

beforeEach(() => {
  vi.resetAllMocks()
  db.auth.mockResolvedValue({ session: { user: { email: 'admin@example.org' } }, isAdmin: true })
})

it.each([users, stats])('管理者以外は集計・一覧のクエリを実行しない', async get => {
  db.auth.mockResolvedValueOnce({ session: null })
  expect((await get()).status).toBe(401)
  db.auth.mockResolvedValueOnce({ session: { user: { email: 'user@example.org' } }, isAdmin: false })
  expect((await get()).status).toBe(403)
  for (const query of [db.findMany, db.products, db.vehicles, db.users, db.tags]) expect(query).not.toHaveBeenCalled()
})

it('直近の製品数と保有車両数の合計を返す', async () => {
  db.products.mockResolvedValueOnce(10).mockResolvedValueOnce(2).mockResolvedValueOnce(6)
  db.vehicles.mockResolvedValueOnce(20).mockResolvedValueOnce(4)
  db.users.mockResolvedValueOnce(7).mockResolvedValueOnce(5)
  db.tags.mockResolvedValue(3)
  expect(await (await stats()).json()).toEqual({
    totalProducts: 10, totalOwnedVehicles: 20, totalUsers: 7,
    recentImports: 6, activeUsers: 5, totalTags: 3, taggedProducts: 6
  })
})

it('ユーザー一覧はパスワードを取得せず公開項目だけを選ぶ', async () => {
  db.findMany.mockResolvedValue([{ id: 1 }])
  expect(await (await users()).json()).toEqual({ users: [{ id: 1 }] })
  expect(db.findMany).toHaveBeenCalledWith({
    select: {
      id: true, name: true, email: true, image: true, emailVerified: true,
      createdAt: true, updatedAt: true, _count: { select: { ownedVehicles: true } }
    },
    orderBy: { createdAt: 'desc' }
  })
})
