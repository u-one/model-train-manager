import { NextRequest } from 'next/server'
import { beforeEach, expect, it, vi } from 'vitest'
import { DELETE, PUT } from './route'

const mocks = vi.hoisted(() => ({ auth: vi.fn(), update: vi.fn(), deleteMany: vi.fn() }))
vi.mock('@/lib/server/auth', () => ({ getAuthContext: mocks.auth }))
vi.mock('@/lib/prisma', () => ({ prisma: { tag: mocks } }))

const session = { user: { email: 'editor@example.test' } }
const params = Promise.resolve({ id: '3' })
function request(method: 'PUT' | 'DELETE') {
  return new NextRequest('http://localhost/api/tags/3', {
    method, body: method === 'PUT' ? JSON.stringify({ description: null }) : undefined
  })
}

beforeEach(() => vi.resetAllMocks())

it.each(['PUT', 'DELETE'] as const)('%s はタグIDが不正でも認証・管理者確認を優先する', async method => {
  const handler = method === 'PUT' ? PUT : DELETE
  mocks.auth.mockResolvedValueOnce({ session: null }).mockResolvedValueOnce({ session, isAdmin: false })
  const invalid = { params: Promise.resolve({ id: '0' }) }
  const unauthenticated = await handler(request(method), invalid)
  expect(unauthenticated.status).toBe(401)
  expect(await unauthenticated.json()).toEqual({ error: 'ログインが必要です', code: 'UNAUTHENTICATED' })
  const forbidden = await handler(request(method), invalid)
  expect(forbidden.status).toBe(403)
  expect(await forbidden.json()).toEqual({ error: '管理者権限が必要です', code: 'FORBIDDEN' })
  expect(mocks.update).not.toHaveBeenCalled()
  expect(mocks.deleteMany).not.toHaveBeenCalled()
})

it('管理者は説明だけを解除でき、存在しないタグの削除では404を受け取る', async () => {
  mocks.auth.mockResolvedValue({ session, isAdmin: true })
  mocks.update.mockResolvedValue({ id: 3, description: null })
  mocks.deleteMany.mockResolvedValue({ count: 0 })
  expect((await PUT(request('PUT'), { params })).status).toBe(200)
  expect(mocks.update).toHaveBeenCalledExactlyOnceWith({ where: { id: 3 }, data: { description: null } })
  expect((await DELETE(request('DELETE'), { params })).status).toBe(404)
})
