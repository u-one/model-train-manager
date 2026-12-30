import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { useHomeStats } from './useHomeStats'

afterEach(() => vi.unstubAllGlobals())

it('切替前の統計と遅れて届いた応答を表示しない', async () => {
  let finish!: (response: Response) => void
  const slow = new Promise<Response>(resolve => { finish = resolve })
  const fetchStats = vi.fn().mockResolvedValueOnce(Response.json({}))
    .mockResolvedValueOnce(Response.json({ totalOwnedVehicles: 7 }))
    .mockReturnValueOnce(slow)
    .mockResolvedValueOnce(Response.json({ totalOwnedVehicles: 2 }))
  vi.stubGlobal('fetch', fetchStats)
  const { result, rerender } = renderHook(email => useHomeStats(email, false), { initialProps: 'A' })
  await waitFor(() => expect(result.current.userStats?.totalOwnedVehicles).toBe(7))
  rerender('B')
  expect(result.current.userStats).toBeUndefined()
  rerender('C')
  await waitFor(() => expect(result.current.userStats?.totalOwnedVehicles).toBe(2))
  await act(async () => finish(Response.json({ totalOwnedVehicles: 9 })))
  expect(result.current.userStats?.totalOwnedVehicles).toBe(2)
  rerender('')
  expect(result.current.userStats).toBeUndefined()
})

it('認証中は公開統計だけ取得し、通信失敗後も読み込み中のままにしない', async () => {
  const request = vi.fn().mockResolvedValueOnce(new Response(null, { status: 503 }))
    .mockRejectedValueOnce(new Error('offline'))
  vi.stubGlobal('fetch', request)
  const log = vi.spyOn(console, 'error').mockImplementation(() => {})
  try {
    const { result, rerender } = renderHook(pending => useHomeStats('A', pending), { initialProps: true })
    await waitFor(() => expect(result.current.publicStats).toBeNull())
    expect(request).toHaveBeenCalledTimes(1)
    expect(result.current.loading).toBe(true)
    rerender(false)
    await waitFor(() => expect(result.current.loading).toBe(false))
    expect(result.current.userStats).toBeNull()
    expect(result.current.recentVehicles).toEqual([])
  } finally {
    log.mockRestore()
  }
})

it('利用者切替で中断した取得エラーは新しい統計を消さない', async () => {
  let cancel!: (reason: Error) => void
  const pending = new Promise<Response>((_, reject) => { cancel = reject })
  vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(Response.json({}))
    .mockReturnValueOnce(pending).mockResolvedValueOnce(Response.json({ totalOwnedVehicles: 3 })))
  const { result, rerender } = renderHook(email => useHomeStats(email, false), { initialProps: 'A' })
  rerender('B')
  await waitFor(() => expect(result.current.userStats?.totalOwnedVehicles).toBe(3))
  await act(async () => cancel(new Error('cancelled')))
  expect(result.current.userStats?.totalOwnedVehicles).toBe(3)
})
