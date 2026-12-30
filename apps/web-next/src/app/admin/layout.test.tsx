import { act, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import AdminLayoutPage from './layout'

const auth = vi.hoisted(() => ({ session: vi.fn(), push: vi.fn() }))
vi.mock('next-auth/react', () => ({ useSession: auth.session }))
vi.mock('next/navigation', () => ({ useRouter: () => auth }))
vi.mock('@/components/admin/AdminLayout', () => ({ default: ({ children }: { children: React.ReactNode }) => children }))

const admin = 'admin@example.test'
const member = 'member@example.test'
const page = () => <AdminLayoutPage>管理者専用</AdminLayoutPage>

function login(email: string) {
  auth.session.mockReturnValue({ status: 'authenticated', data: { user: { email } } })
}

beforeEach(() => {
  vi.resetAllMocks()
  login(admin)
})
afterEach(() => vi.unstubAllGlobals())

it('管理者が認証されるまで内容を隠して、管理者だけに表示する', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ isAdmin: true, email: admin })))
  render(page())
  expect(screen.queryByText('管理者専用')).toBeNull()
  expect(await screen.findByText('管理者専用')).toBeVisible()
  expect(auth.push).not.toHaveBeenCalled()
})

it('未ログインなら認可APIを呼ばずログインへ移動する', async () => {
  auth.session.mockReturnValue({ status: 'unauthenticated', data: null })
  vi.stubGlobal('fetch', vi.fn())
  render(page())
  await waitFor(() => expect(auth.push).toHaveBeenCalledWith('/auth/signin'))
  expect(fetch).not.toHaveBeenCalled()
  expect(screen.queryByText('管理者専用')).toBeNull()
})

it('管理者から一般ユーザーに切り替わった瞬間に古い管理内容を隠す', async () => {
  const request = vi.fn().mockResolvedValueOnce(Response.json({ isAdmin: true, email: admin }))
    .mockResolvedValueOnce(Response.json({ isAdmin: false, email: member }))
  vi.stubGlobal('fetch', request)
  const { rerender } = render(page())
  await screen.findByText('管理者専用')
  login(member)
  rerender(page())
  expect(screen.queryByText('管理者専用')).toBeNull()
  await waitFor(() => expect(auth.push).toHaveBeenCalledWith('/'))
})

it('前の利用者の遅い拒否応答が到着しても管理者画面から移動しない', async () => {
  let resolve!: (response: Response) => void
  const request = vi.fn().mockReturnValueOnce(new Promise(done => { resolve = done }))
    .mockResolvedValueOnce(Response.json({ isAdmin: true, email: admin }))
  vi.stubGlobal('fetch', request)
  login(member)
  const { rerender } = render(page())
  login(admin)
  rerender(page())
  await screen.findByText('管理者専用')
  await act(async () => resolve(Response.json({ isAdmin: false, email: member })))
  expect(auth.push).not.toHaveBeenCalled()
  expect(screen.getByText('管理者専用')).toBeVisible()
  expect(request.mock.calls[0][1].signal.aborted).toBe(true)
})

it('現在の利用者に対応しない認可応答は採用しない', async () => {
  login(member)
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ isAdmin: true, email: admin })))
  render(page())
  await waitFor(() => expect(auth.push).toHaveBeenCalledWith('/'))
  expect(screen.queryByText('管理者専用')).toBeNull()
})
