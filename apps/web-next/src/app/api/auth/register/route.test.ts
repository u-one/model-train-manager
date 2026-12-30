// @vitest-environment node
import { NextRequest } from 'next/server'
import { beforeEach, expect, it, vi } from 'vitest'
import { POST } from './route'

const db = vi.hoisted(() => ({ findUnique: vi.fn(), create: vi.fn(), hash: vi.fn() }))
vi.mock('@/lib/prisma', () => ({ prisma: { user: db } }))
vi.mock('bcryptjs', () => ({ default: { hash: db.hash } }))
vi.mock('@/lib/server/auth', () => ({ getAuthContext: vi.fn() }))

const email = 'user@example.org'
const name = '利用者'
function register(password = 'test-password') {
  return POST(new NextRequest('http://localhost/api/auth/register', {
    method: 'POST', body: JSON.stringify({ name, email, password })
  }))
}

beforeEach(() => { vi.resetAllMocks() })

it('不正な入力と登録済みメールは書き込まない', async () => {
  expect((await register('short')).status).toBe(400)
  expect(db.findUnique).not.toHaveBeenCalled()
  db.findUnique.mockResolvedValue({ id: 1 })
  const duplicate = await register()
  expect(duplicate.status).toBe(409)
  expect(await duplicate.json()).toMatchObject({ code: 'CONFLICT' })
  expect(db.hash).not.toHaveBeenCalled()
  expect(db.create).not.toHaveBeenCalled()
})

it('ハッシュ化して保存し、登録情報だけを返す', async () => {
  db.hash.mockResolvedValue('hashed')
  db.create.mockResolvedValue({ id: 5, email, name })
  const response = await register()
  expect(response.status).toBe(201)
  expect(db.hash).toHaveBeenCalledWith('test-password', 12)
  expect(db.create).toHaveBeenCalledWith({
    data: { email, name, password: 'hashed' },
    select: { id: true, email: true, name: true, createdAt: true }
  })
  expect((await response.json()).user).toEqual({ id: 5, email, name })
})
