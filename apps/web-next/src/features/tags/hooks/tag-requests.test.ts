import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { useAdminTags } from './useAdminTags'
import { useBulkTagEdit } from './useBulkTagEdit'
import { useTagCategories } from './useTagCategories'

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

function pendingRequest() {
  let resolve!: (response: Response) => void
  let reject!: (reason: Error) => void
  const pending = new Promise<Response>((success, failure) => {
    resolve = success
    reject = failure
  })
  const request = vi.fn().mockReturnValueOnce(pending)
  vi.stubGlobal('fetch', request)
  return { resolve, reject, request }
}

it('タグ未選択では一括適用の確認や通信を行わない', async () => {
  vi.stubGlobal('alert', vi.fn())
  vi.stubGlobal('confirm', vi.fn())
  vi.stubGlobal('fetch', vi.fn())
  const { result } = renderHook(() => useBulkTagEdit([1], vi.fn(), vi.fn()))
  await act(() => result.current.handleApply())
  expect(alert).toHaveBeenCalledExactlyOnceWith('タグを選択してください')
  expect(confirm).not.toHaveBeenCalled()
  expect(fetch).not.toHaveBeenCalled()
  expect(result.current.processing).toBe(false)
})

it('一括適用中に再度呼ばれても確認、送信、完了通知は一度だけ実行する', async () => {
  const { request, resolve } = pendingRequest()
  vi.stubGlobal('alert', vi.fn())
  vi.stubGlobal('confirm', vi.fn(() => true))
  const complete = vi.fn()
  const close = vi.fn()
  const { result } = renderHook(() => useBulkTagEdit([1], complete, close))
  act(() => result.current.handleTagToggle(9))
  act(() => { void result.current.handleApply() })
  expect(result.current.processing).toBe(true)
  await act(() => result.current.handleApply())
  expect(confirm).toHaveBeenCalledOnce()
  expect(request).toHaveBeenCalledOnce()
  expect(complete).not.toHaveBeenCalled()
  await act(async () => resolve(Response.json({ updatedCount: 1 })))
  expect(result.current.processing).toBe(false)
  expect(complete).toHaveBeenCalledOnce()
  expect(close).toHaveBeenCalledOnce()
})

it.each(['成功', '失敗'])('カテゴリ取得中に画面を閉じた場合、遅れて届いた%sを無視する', async status => {
  const error = vi.spyOn(console, 'error').mockImplementation(() => {})
  const { request, resolve, reject } = pendingRequest()
  const { unmount } = renderHook(useTagCategories)
  const signal = request.mock.calls[0][1].signal
  expect(signal.aborted).toBe(false)
  unmount()
  expect(signal.aborted).toBe(true)
  const readTags = vi.fn(() => [])
  await act(async () => {
    if (status === '失敗') reject(new Error('aborted'))
    else resolve(Object.assign(new Response(), { json: async () => ({ get tags() { return readTags() } }) }))
  })
  expect(readTags).not.toHaveBeenCalled()
  expect(error).not.toHaveBeenCalled()
})

it('カテゴリ取得エラーを記録し空の一覧で読み込みを終了する', async () => {
  const error = vi.spyOn(console, 'error').mockImplementation(() => {})
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 500 })))
  const { result } = renderHook(useTagCategories)
  await waitFor(() => expect(result.current.loading).toBe(false))
  expect(result.current.tags).toEqual([])
  expect(result.current.categories).toEqual([])
  expect(error).toHaveBeenCalledWith('Failed to fetch tags:', expect.any(Error))
})

it('タグとカテゴリの省略時には空の一覧を返す', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({})))
  const { result } = renderHook(useTagCategories)
  await waitFor(() => expect(result.current.loading).toBe(false))
  expect(result.current.tags).toEqual([])
  expect(result.current.categories).toEqual([])
  expect(result.current.expandedCategories.size).toBe(0)
})

it.each(['成功', '失敗'])('管理タグの条件変更前のリクエストが遅れて%sしても最新の一覧を維持する', async status => {
  const { request, resolve, reject } = pendingRequest()
  const latest = [{ id: 2, category: 'company', name: 'JR' }]
  request.mockResolvedValueOnce(Response.json({ tags: latest, total: 1 }))
  const { result } = renderHook(useAdminTags)
  act(() => result.current.setCategoryFilter('company'))
  expect(request.mock.calls[0][1].signal.aborted).toBe(true)
  await waitFor(() => expect(result.current.tags).toEqual(latest))
  await act(async () => {
    if (status === '失敗') reject(new Error('aborted'))
    else resolve(Response.json({ tags: [], total: 0 }))
  })
  expect(result.current.tags).toEqual(latest)
  expect(result.current.total).toBe(1)
  expect(result.current.failed).toBe(false)
  expect(result.current.loading).toBe(false)
})
