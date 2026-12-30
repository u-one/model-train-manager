import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { useDetailDelete } from './useDetailDelete'

const router = vi.hoisted(() => ({ push: vi.fn() }))
vi.mock('next/navigation', () => ({ useRouter: () => router }))

beforeEach(() => {
  vi.clearAllMocks()
  vi.stubGlobal('confirm', vi.fn(() => true))
  vi.stubGlobal('alert', vi.fn())
})
afterEach(() => vi.unstubAllGlobals())

it.each([200, 404])('画面を離れてからの削除応答 %i では通知・遷移しない', async status => {
  let finish!: (response: Response) => void
  const request = vi.fn().mockReturnValue(new Promise(resolve => { finish = resolve }))
  vi.stubGlobal('fetch', request)
  const { result, unmount } = renderHook(() => useDetailDelete('/products/1', '/products', '削除確認'))
  let pending!: Promise<void>
  act(() => { pending = result.current.remove() })
  expect(result.current.deleting).toBe(true)
  unmount()
  expect(request.mock.calls[0][1].signal.aborted).toBe(true)
  finish(new Response(null, { status }))
  await pending
  expect(router.push).not.toHaveBeenCalled()
  expect(alert).not.toHaveBeenCalled()
})

it('確認をキャンセルすると送信せず、削除の成功時のみ一覧に戻る', async () => {
  const request = vi.fn().mockResolvedValueOnce(new Response(null, { status: 404 }))
    .mockResolvedValueOnce(new Response(null))
  vi.stubGlobal('fetch', request)
  vi.mocked(confirm).mockReturnValueOnce(false)
  const { result } = renderHook(() => useDetailDelete('/products/1', '/products', '削除確認'))
  await act(async () => result.current.remove())
  expect(request).not.toHaveBeenCalled()
  await act(async () => result.current.remove())
  expect(alert).toHaveBeenCalledWith('削除に失敗しました')
  expect(router.push).not.toHaveBeenCalled()
  await act(async () => result.current.remove())
  expect(request).toHaveBeenCalledWith('/api/products/1', expect.objectContaining({ method: 'DELETE' }))
  expect(router.push).toHaveBeenCalledExactlyOnceWith('/products')
})
