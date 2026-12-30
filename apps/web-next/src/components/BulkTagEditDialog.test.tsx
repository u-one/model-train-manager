import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import BulkTagEditDialog from './BulkTagEditDialog'

afterEach(() => vi.unstubAllGlobals())

function setup() {
  const request = vi.fn().mockImplementation(() => Promise.resolve(Response.json({
    tags: [{ id: 7, name: '電車', category: 'vehicle_type' }],
    categories: [{ category: 'vehicle_type', count: 1 }]
  })))
  vi.stubGlobal('fetch', request)
  vi.stubGlobal('alert', vi.fn())
  vi.stubGlobal('confirm', vi.fn(() => true))
  const props = { selectedProductIds: [2], onComplete: vi.fn(), onClose: vi.fn() }
  return { ...props, request, dialog: <BulkTagEditDialog {...props} /> }
}

it('選択・解除後にキャンセルして再表示すると空に戻る', async () => {
  const { dialog, onClose } = setup()
  const view = render(dialog)
  const tag = await screen.findByRole('checkbox')
  fireEvent.click(tag)
  expect(tag).toBeChecked()
  fireEvent.click(tag)
  expect(tag).not.toBeChecked()
  fireEvent.click(tag)
  fireEvent.click(screen.getByText('キャンセル'))
  expect(onClose).toHaveBeenCalledOnce()
  view.unmount()
  render(dialog)
  expect(await screen.findByRole('checkbox')).not.toBeChecked()
})

it.each([['追加', 'add'], ['削除', 'remove'], ['上書き', 'replace']])('%sの失敗後は選択を維持し、再試行中の二重送信を防ぐ', async (label, mode) => {
  const { dialog, request, onComplete } = setup()
  render(dialog)
  const tag = await screen.findByRole('checkbox')
  if (mode === 'add') fireEvent.click(screen.getByText('上書き'))
  fireEvent.click(screen.getByText(label))
  expect(screen.getByText(`• モード: ${label}`)).toBeVisible()
  fireEvent.click(tag)
  const apply = screen.getByText('1件に適用')
  request.mockResolvedValueOnce(Response.json({ error: '失敗' }, { status: 500 }))
  fireEvent.click(apply)
  await waitFor(() => expect(apply).toBeEnabled())
  expect(tag).toBeChecked()
  expect(onComplete).not.toHaveBeenCalled()
  request.mockResolvedValueOnce(Response.json({ updatedCount: 1 }))
  fireEvent.click(apply)
  fireEvent.click(apply)
  await waitFor(() => expect(onComplete).toHaveBeenCalledOnce())
  expect(request).toHaveBeenCalledTimes(3)
  expect(JSON.parse(request.mock.calls[2][1].body)).toEqual({ productIds: [2], mode, tagIds: [7] })
})

it('カテゴリを閉じても選択を保持し、確認を取り消した場合には送信しない', async () => {
  const { dialog, request, onClose } = setup()
  render(dialog)
  fireEvent.click(await screen.findByRole('checkbox'))
  const category = screen.getByText('車種')
  fireEvent.click(category)
  expect(screen.queryByRole('checkbox')).toBeNull()
  fireEvent.click(category)
  expect(screen.getByRole('checkbox')).toBeChecked()
  vi.mocked(confirm).mockReturnValueOnce(false)
  fireEvent.click(screen.getByText('1件に適用'))
  expect(request).toHaveBeenCalledTimes(1)
  expect(onClose).not.toHaveBeenCalled()
})

it('通信切断を通知し、同じ選択で再送できる', async () => {
  const { dialog, request, onComplete } = setup()
  render(dialog)
  fireEvent.click(await screen.findByRole('checkbox'))
  const error = vi.spyOn(console, 'error').mockImplementation(() => {})
  try {
    request.mockRejectedValueOnce(new Error('offline'))
    fireEvent.click(screen.getByText('1件に適用'))
    await waitFor(() => expect(alert).toHaveBeenCalledWith('タグ更新中にエラーが発生しました'))
    expect(screen.getByRole('checkbox')).toBeChecked()
    request.mockResolvedValueOnce(Response.json({ updatedCount: 1 }))
    fireEvent.click(screen.getByText('1件に適用'))
    await waitFor(() => expect(onComplete).toHaveBeenCalledOnce())
  } finally {
    error.mockRestore()
  }
})

it('選択中のタグを個別解除またはクリアしたら一括適用できない', async () => {
  const { dialog, request } = setup()
  render(dialog)
  const tag = await screen.findByRole('checkbox')
  const apply = screen.getByText('1件に適用')
  for (const action of ['×', 'クリア (1)']) {
    fireEvent.click(tag)
    expect(apply).toBeEnabled()
    fireEvent.click(screen.getByText(action))
    expect(tag).not.toBeChecked()
    expect(apply).toBeDisabled()
  }
  expect(request).toHaveBeenCalledTimes(1)
})
