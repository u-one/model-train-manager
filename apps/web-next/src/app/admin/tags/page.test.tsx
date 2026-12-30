import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import AdminTags from './page'

afterEach(() => vi.unstubAllGlobals())

it('削除に失敗したらダイアログを維持し、再試行中に離れた場合は通信を中止する', async () => {
  const data = { tags: [{ id: 3, name: '特急', category: 'vehicle_type' }], total: 1 }
  const request = vi.fn().mockResolvedValueOnce(Response.json(data))
    .mockResolvedValueOnce(Response.json({ error: '削除失敗' }, { status: 409 }))
    .mockReturnValueOnce(new Promise(() => {}))
  vi.stubGlobal('fetch', request)
  vi.stubGlobal('alert', vi.fn())
  const { unmount } = render(<AdminTags />)
  fireEvent.click(await screen.findByLabelText('特急を削除'))
  fireEvent.click(screen.getByText('削除'))
  await waitFor(() => expect(alert).toHaveBeenCalledWith('削除失敗'))
  fireEvent.click(await screen.findByText('削除'))
  const signal = request.mock.calls[2][1].signal
  expect(signal.aborted).toBe(false)
  unmount()
  expect(signal.aborted).toBe(true)
})

it('編集と削除は選択したタグへ送信し、成功ごとに一覧を再取得する', async () => {
  const data = { tags: [{ id: 3, name: '特急', category: 'vehicle_type' }], total: 1 }
  const request = vi.fn()
    .mockResolvedValueOnce(Response.json(data))
    .mockResolvedValueOnce(Response.json({}))
    .mockResolvedValueOnce(Response.json(data))
    .mockResolvedValueOnce(Response.json({}))
    .mockResolvedValueOnce(Response.json({ tags: [], total: 0 }))
  vi.stubGlobal('fetch', request)
  render(<AdminTags />)
  fireEvent.click(await screen.findByLabelText('特急を編集'))
  fireEvent.click(screen.getByText('更新'))
  await waitFor(() => expect(screen.queryByText('タグを編集')).toBeNull())
  expect(request).toHaveBeenCalledWith('/api/tags/3', expect.objectContaining({ method: 'PUT' }))
  fireEvent.click(await screen.findByLabelText('特急を削除'))
  fireEvent.click(screen.getByText('削除'))
  await waitFor(() => expect(request).toHaveBeenCalledTimes(5))
  expect(request).toHaveBeenCalledWith('/api/tags/3', expect.objectContaining({ method: 'DELETE' }))
  expect(screen.queryByLabelText('特急を編集')).toBeNull()
})

it('タグ編集をキャンセルした後は新規作成をPOSTし、失敗後は入力を残す', async () => {
  const data = { tags: [{ id: 3, name: '特急', category: 'vehicle_type' }], total: 1 }
  const request = vi.fn().mockResolvedValueOnce(Response.json(data))
    .mockResolvedValueOnce(Response.json({ error: '重複' }, { status: 409 }))
    .mockResolvedValueOnce(Response.json({}))
    .mockResolvedValueOnce(Response.json(data))
  vi.stubGlobal('fetch', request)
  render(<AdminTags />)
  fireEvent.click(await screen.findByLabelText('特急を編集'))
  expect(screen.getByDisplayValue('特急')).toBeVisible()
  fireEvent.click(screen.getByText('キャンセル'))
  expect(screen.queryByText('タグを削除')).toBeNull()
  fireEvent.click(screen.getByText('新規作成'))
  fireEvent.change(screen.getAllByRole('textbox')[1], { target: { value: '快速' } })
  fireEvent.change(screen.getAllByRole('combobox')[1], { target: { value: 'vehicle_type' } })
  fireEvent.click(screen.getByText('作成'))
  expect(await screen.findByText('重複')).toBeVisible()
  expect(screen.getByDisplayValue('快速')).toBeVisible()
  fireEvent.click(screen.getByText('作成'))
  await waitFor(() => expect(request).toHaveBeenCalledTimes(4))
  expect(request).toHaveBeenCalledWith('/api/tags', expect.objectContaining({ method: 'POST' }))
  expect(screen.queryByText('タグを作成')).toBeNull()
})

it('使用数を一覧と削除確認に表示し、キャンセル時には送信しない', async () => {
  const tags = [
    { id: 3, name: '特急', category: 'vehicle_type', _count: { productTags: 2 } },
    { id: 4, name: '普通', category: 'vehicle_type', _count: { productTags: 0 } }
  ]
  const request = vi.fn().mockResolvedValueOnce(Response.json({ tags, total: 2 }))
  vi.stubGlobal('fetch', request)
  render(<AdminTags />)
  expect(await screen.findByText('2製品')).toBeVisible()
  expect(screen.getByText('0製品')).toBeVisible()
  expect(request.mock.calls[0][0]).toContain('includeProductCount=true')
  fireEvent.click(screen.getByLabelText('特急を削除'))
  expect(screen.getByText(/2個の製品で使用されています/)).toBeVisible()
  fireEvent.click(screen.getByText('キャンセル'))
  expect(request).toHaveBeenCalledOnce()
})

it('カテゴリ切替に失敗したら以前の行を操作させず、同じ条件で再試行する', async () => {
  const request = vi.fn()
    .mockResolvedValueOnce(Response.json({ tags: [{ id: 1, name: '特急', category: 'vehicle_type' }], total: 101 }))
    .mockResolvedValueOnce(new Response(null, { status: 500 }))
    .mockResolvedValueOnce(Response.json({ tags: [{ id: 2, name: 'JR', category: 'company' }], total: 1 }))
  vi.stubGlobal('fetch', request)
  render(<AdminTags />)
  await screen.findByLabelText('特急を編集')
  fireEvent.change(screen.getByRole('combobox'), { target: { value: 'company' } })
  expect(await screen.findByRole('alert')).toBeVisible()
  expect(screen.queryByLabelText('特急を編集')).toBeNull()
  expect(screen.queryByLabelText('特急を削除')).toBeNull()
  expect(screen.queryByText('次へ')).toBeNull()
  fireEvent.click(screen.getByText('再試行'))
  expect(await screen.findByText('JR')).toBeVisible()
  expect(request.mock.calls[1][0]).toContain('category=company')
  expect(request.mock.calls[2][0]).toBe(request.mock.calls[1][0])
})
