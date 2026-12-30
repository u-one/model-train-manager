import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { useAdmin } from './useAdmin'

const session = vi.hoisted(() => vi.fn())
vi.mock('next-auth/react', () => ({ useSession: session }))
afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

const email = 'admin@example.test'
const signedIn = { status: 'authenticated', data: { user: { email } } }

it('セッション確認中やメールなしでは照会せず、管理者のログアウト時は権限を消す', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ email, isAdmin: true })))
  session.mockReturnValue({ status: 'loading' })
  const { result, rerender } = renderHook(useAdmin)
  expect(result.current).toEqual({ loading: true, isAdmin: false })
  session.mockReturnValue({ status: 'authenticated', data: { user: {} } })
  rerender()
  expect(result.current).toEqual({ loading: false, isAdmin: false })
  expect(fetch).not.toHaveBeenCalled()
  session.mockReturnValue(signedIn)
  rerender()
  await waitFor(() => expect(result.current.isAdmin).toBe(true))
  session.mockReturnValue({ status: 'unauthenticated' })
  rerender()
  expect(result.current).toEqual({ loading: false, isAdmin: false })
})

it.each(['通信エラー', 'HTTPエラー'])('%sでも権限を付与せず照会を終了する', async failure => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => {})
  session.mockReturnValue(signedIn)
  const request = failure === '通信エラー' ? vi.fn().mockRejectedValue(new Error('offline'))
    : vi.fn().mockResolvedValue(Response.json({ isAdmin: true, email }, { status: 500 }))
  vi.stubGlobal('fetch', request)
  const { result } = renderHook(useAdmin)
  await waitFor(() => expect(result.current).toEqual({ loading: false, isAdmin: false }))
  expect(log).toHaveBeenCalledTimes(failure === '通信エラー' ? 1 : 0)
})

it('画面を離れた後の通信中断はエラーにしない', async () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => {})
  session.mockReturnValue(signedIn)
  let reject!: (error: Error) => void
  vi.stubGlobal('fetch', vi.fn().mockReturnValue(new Promise((_, fail) => { reject = fail })))
  const { unmount } = renderHook(useAdmin)
  unmount()
  await act(async () => reject(new Error('aborted')))
  expect(log).not.toHaveBeenCalled()
})
