import { NextRequest } from 'next/server'
import { beforeEach, expect, it, vi } from 'vitest'
import { GET } from './route'

const mockTag = vi.hoisted(() => ({ findMany: vi.fn(), count: vi.fn(), groupBy: vi.fn() }))
vi.mock('@/lib/prisma', () => ({ prisma: { tag: mockTag } }))
vi.mock('@/lib/server/auth', () => ({ getAuthContext: vi.fn() }))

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
