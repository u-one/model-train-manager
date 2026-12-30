import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { MAX_CONVERSION_COUNT } from '@/constants/conversion'
import { useVehicleActions } from './useVehicleActions'

const refresh = vi.fn()
const request = vi.fn()
beforeEach(() => {
  refresh.mockReset()
  vi.stubGlobal('fetch', request.mockReset())
  vi.stubGlobal('alert', vi.fn())
})
afterEach(() => vi.unstubAllGlobals())

it('選択上限に達しても解除して別の車両を追加できる', () => {
  const { result } = renderHook(() => useVehicleActions(refresh))
  act(() => {
    result.current.startSelection()
    for (let id = 1; id <= MAX_CONVERSION_COUNT + 1; id++) result.current.toggleSelected(id)
  })
  expect(result.current.selectedIds.size).toBe(MAX_CONVERSION_COUNT)
  expect(result.current.selectedIds.has(MAX_CONVERSION_COUNT + 1)).toBe(false)
  act(() => {
    result.current.toggleSelected(1)
    result.current.toggleSelected(MAX_CONVERSION_COUNT + 1)
  })
  expect(result.current.selectedIds.has(MAX_CONVERSION_COUNT + 1)).toBe(true)
})

it('失敗時に選択を維持し、再試行でスキップ理由を通知して選択を解除する', async () => {
  request.mockResolvedValueOnce(Response.json({ error: '対象外' }, { status: 404 }))
    .mockResolvedValueOnce(Response.json({ results: {
      convertedVehicleCount: 0, createdProductCount: 0, linkedExistingProductCount: 0,
      skipped: [{ ownedVehicleId: 7, reason: '未設定' }]
    } }))
  const { result } = renderHook(() => useVehicleActions(refresh))
  act(() => {
    result.current.startSelection()
    result.current.toggleSelected(7)
    result.current.setOperation('変換')
  })
  await act(async () => result.current.confirm())
  expect(request).toHaveBeenCalledWith('/api/owned-vehicles/convert-to-products', expect.objectContaining({
    method: 'POST', body: JSON.stringify({ ownedVehicleIds: [7] })
  }))
  expect(alert).toHaveBeenCalledWith('変換に失敗しました: 対象外')
  expect(result.current.selectedIds.has(7)).toBe(true)
  expect(refresh).not.toHaveBeenCalled()
  await act(async () => result.current.confirm())
  expect(alert).toHaveBeenCalledWith(expect.stringContaining('ID 7: 未設定'))
  expect(result.current.selectMode).toBe(false)
  expect(result.current.selectedIds.size).toBe(0)
  expect(refresh).toHaveBeenCalledOnce()
})

it('本人の全削除を二重送信せず、離脱時の遅い応答を破棄する', async () => {
  let finish!: (response: Response) => void
  request.mockReturnValue(new Promise(resolve => { finish = resolve }))
  const { result, unmount } = renderHook(() => useVehicleActions(refresh))
  act(() => result.current.setOperation('削除'))
  let pending!: Promise<void>
  act(() => { pending = result.current.confirm() })
  await result.current.confirm()
  expect(request).toHaveBeenCalledExactlyOnceWith('/api/owned-vehicles/delete-all', expect.objectContaining({ method: 'DELETE' }))
  unmount()
  expect(request.mock.calls[0][1].signal.aborted).toBe(true)
  finish(Response.json({ deletedCount: 2, deletedMaintenanceRecords: 3 }))
  await pending
  expect(alert).not.toHaveBeenCalled()
  expect(refresh).not.toHaveBeenCalled()
})
