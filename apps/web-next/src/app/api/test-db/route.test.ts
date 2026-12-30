// @vitest-environment node
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { GET } from './route'

const db = vi.hoisted(() => ({ auth: vi.fn(), users: vi.fn(), products: vi.fn() }))
vi.mock('@/lib/server/auth', () => ({ getAuthContext: db.auth }))
vi.mock('@/lib/prisma', () => ({
  prisma: { user: { count: db.users }, product: { count: db.products } }
}))

const session = { user: { email: 'admin@example.test' } }

beforeEach(() => {
  vi.resetAllMocks()
  db.auth.mockResolvedValue({ session, isAdmin: true })
  db.users.mockResolvedValue(7)
  db.products.mockResolvedValue(19)
})
afterEach(() => vi.restoreAllMocks())

it.each([
  [{ session: null }, 401, 'UNAUTHENTICATED', 'ログインが必要です'],
  [{ session, isAdmin: false }, 403, 'FORBIDDEN', '管理者権限が必要です']
] as const)('管理者以外のDB診断は集計せず拒否する (%#)', async (context, status, code, error) => {
  db.auth.mockResolvedValue(context)
  const response = await GET()
  expect(response.status).toBe(status)
  expect(await response.json()).toEqual({ error, code })
  expect(db.users).not.toHaveBeenCalled()
  expect(db.products).not.toHaveBeenCalled()
})

it('管理者にはユーザー数・製品数・確認時刻を返す', async () => {
  const response = await GET()
  expect(response.status).toBe(200)
  expect(await response.json()).toEqual({
    success: true,
    message: 'データベース接続成功',
    data: { userCount: 7, productCount: 19, timestamp: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T.*Z$/) }
  })
  expect(db.users).toHaveBeenCalledOnce()
  expect(db.products).toHaveBeenCalledOnce()
})

it('集計が一方でも失敗したら部分的な件数や接続情報を応答に含めない', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  db.users.mockRejectedValue(new Error('database connection details'))
  const response = await GET()
  expect(response.status).toBe(500)
  expect(await response.json()).toEqual({
    error: 'データベース接続を確認できませんでした',
    code: 'INTERNAL_ERROR'
  })
  expect(db.products).toHaveBeenCalledOnce()
})
