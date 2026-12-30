import { act, renderHook } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { useCSVImport } from './useCSVImport'

afterEach(() => vi.unstubAllGlobals())

it('ファイル未選択かつ入力欄未接続でも取込・リセットで送信しない', async () => {
  const request = vi.fn()
  vi.stubGlobal('fetch', request)
  const { result } = renderHook(() => useCSVImport({ title: '製品', endpoint: '/products' }))
  await act(async () => {
    await result.current.handleImport()
    result.current.handleReset()
  })
  expect(request).not.toHaveBeenCalled()
  expect(result.current.importing).toBe(false)
  expect(result.current.response).toBeUndefined()
})
