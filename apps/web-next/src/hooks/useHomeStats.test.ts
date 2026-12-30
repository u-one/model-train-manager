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
