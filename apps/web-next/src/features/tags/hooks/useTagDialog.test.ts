import { act, renderHook } from '@testing-library/react'
import type { FormEvent } from 'react'
import { afterEach, expect, it, vi } from 'vitest'
import { useTagDialog } from './useTagDialog'

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

const event = { preventDefault: vi.fn() } as unknown as FormEvent
const tag = { id: 4, category: 'company', name: 'JR', description: '運営会社', createdAt: '', updatedAt: '' }

it('新規作成時に必須の名前とカテゴリが両方揃うまで送信しない', async () => {
  vi.stubGlobal('fetch', vi.fn())
  const { result } = renderHook(() => useTagDialog(vi.fn()))
  await act(() => result.current.handleSubmit(event))
  act(() => result.current.handleCreateClick())
  await act(() => result.current.handleSubmit(event))
  expect(result.current.formError).toBe('名前とカテゴリは必須です')
  act(() => result.current.setFormData({ name: 'JR', category: '', description: '' }))
  await act(() => result.current.handleSubmit(event))
  expect(fetch).not.toHaveBeenCalled()
})

it('更新時の通信エラーとエラー文のない応答では入力値を保持して再試行できる', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  const request = vi.fn().mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValueOnce(Response.json({}, { status: 500 }))
  vi.stubGlobal('fetch', request)
  const saved = vi.fn()
  const { result } = renderHook(() => useTagDialog(saved))
  act(() => result.current.handleEditClick(tag))
  await act(() => result.current.handleSubmit(event))
  expect(result.current.formError).toBe('タグの更新中にエラーが発生しました')
  await act(() => result.current.handleSubmit(event))
  expect(result.current.formError).toBe('タグの更新に失敗しました')
  expect(result.current.formData.description).toBe(tag.description)
  expect(result.current.submitting).toBe(false)
  expect(saved).not.toHaveBeenCalled()
})

it('削除中は別ダイアログを開かず、画面離脱時は遅れた失敗を無視する', async () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => {})
  let reject!: (error: Error) => void
  vi.stubGlobal('fetch', vi.fn().mockReturnValue(new Promise((_, fail) => { reject = fail })))
  vi.stubGlobal('alert', vi.fn())
  const saved = vi.fn()
  const { result, unmount } = renderHook(() => useTagDialog(saved))
  act(() => result.current.handleDeleteClick(tag))
  act(() => { void result.current.handleDelete() })
  act(() => result.current.handleCreateClick())
  await act(() => result.current.handleDelete())
  expect(fetch).toHaveBeenCalledOnce()
  expect(result.current.dialog?.mode).toBe('削除')
  unmount()
  await act(async () => reject(new Error('aborted')))
  expect(log).not.toHaveBeenCalled()
  expect(alert).not.toHaveBeenCalled()
  expect(saved).not.toHaveBeenCalled()
})
