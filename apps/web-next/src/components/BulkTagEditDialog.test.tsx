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
  fireEvent.click(screen.getByText(label))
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
