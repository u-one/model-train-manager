import { NextRequest } from 'next/server'
import { beforeEach, expect, it, vi } from 'vitest'
import { GET, POST } from './route'

const mockTag = vi.hoisted(() => ({ findMany: vi.fn(), count: vi.fn(), groupBy: vi.fn(), create: vi.fn() }))
const auth = vi.hoisted(() => vi.fn())
vi.mock('@/lib/prisma', () => ({ prisma: { tag: mockTag } }))
vi.mock('@/lib/server/auth', () => ({ getAuthContext: auth }))

const tag = { id: 1, name: '特急', category: 'vehicle_type' }

beforeEach(() => {
  vi.resetAllMocks()
  mockTag.count.mockResolvedValue(1)
  mockTag.groupBy.mockResolvedValue([])
})

it('通常のタグ一覧は使用数を集計しない', async () => {
  mockTag.findMany.mockResolvedValue([tag])
  const response = await GET(new NextRequest('http://localhost/api/tags'))
  expect(mockTag.findMany.mock.calls[0][0].include).toBeUndefined()
  expect(await response.json()).toEqual({ tags: [tag], total: 1, categories: [] })
})

it('使用数の指定時はタグと一緒に製品件数を取得する', async () => {
  const counted = { ...tag, _count: { productTags: 5 } }
  mockTag.findMany.mockResolvedValue([counted])
  const response = await GET(new NextRequest('http://localhost/api/tags?includeProductCount=true&category=vehicle_type'))
  expect(mockTag.findMany).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
    where: { category: 'vehicle_type' },
    include: { _count: { select: { productTags: true } } }
  }))
  expect(await response.json()).toEqual({ tags: [counted], total: 1, categories: [] })
})

const session = { user: { email: 'admin@example.test' } }
const post = (body: string) => POST(new NextRequest('http://localhost/api/tags', { method: 'POST', body }))

it('タグ作成は入力を読む前に管理者権限を確認する', async () => {
  auth.mockResolvedValueOnce({ session: null }).mockResolvedValueOnce({ session, isAdmin: false })
  expect((await post('{')).status).toBe(401)
  expect((await post('{')).status).toBe(403)
  expect(mockTag.create).not.toHaveBeenCalled()
})

it('管理者の作成では入力を検証し、保存したタグを201で返す', async () => {
  auth.mockResolvedValue({ session, isAdmin: true })
  mockTag.create.mockResolvedValue(tag)
  expect((await post('{}')).status).toBe(400)
  const response = await post(JSON.stringify({ name: ' 特急 ', category: tag.category }))
  expect(mockTag.create).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
    data: expect.objectContaining({ name: '特急', category: tag.category })
  }))
  expect(response.status).toBe(201)
  expect(await response.json()).toEqual(tag)
})
