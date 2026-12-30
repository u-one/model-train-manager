import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import AdminProducts from './products/page'
import AdminOwnedVehicles from './owned-vehicles/page'

afterEach(() => vi.unstubAllGlobals())

async function checkPreviousPage(Page: typeof AdminProducts, list: (id: number) => Response) {
  const request = vi.fn().mockResolvedValueOnce(list(1)).mockResolvedValueOnce(list(3)).mockResolvedValueOnce(list(1))
  vi.stubGlobal('fetch', request)
  render(<Page />)
  fireEvent.click(await screen.findByText('次へ'))
  await waitFor(() => expect(screen.getByText('前へ')).toBeEnabled())
  fireEvent.click(screen.getAllByRole('checkbox')[0])
  expect(screen.getByText('2件選択中')).toBeInTheDocument()
  fireEvent.click(screen.getByText('前へ'))
  await waitFor(() => expect(screen.getByText('前へ')).toBeDisabled())
  expect(screen.queryByText('2件選択中')).toBeNull()
  expect(request.mock.calls[2][0]).toContain('page=1')
}

describe.each([
  { Page: AdminProducts, key: 'products', path: 'products', field: 'productIds' },
  { Page: AdminOwnedVehicles, key: 'ownedVehicles', path: 'owned-vehicles', field: 'ownedVehicleIds' }
])('管理画面 $key', ({ Page, key, path, field }) => {
  function list(id: number) {
    return Response.json({
      [key]: [id, id + 1].map(id => ({
        id, name: String(id), user: {}, purchasePriceIncludingTax: null,
        createdAt: '2026-01-01', product: { name: String(id) }
      })),
      pagination: { total: 4, totalPages: 2 }
    })
  }

  it('ページ移動と検索で選択を解除し、確認した表示行だけを送る', async () => {
    const request = vi.fn()
      .mockResolvedValueOnce(list(1))
      .mockResolvedValueOnce(list(3))
      .mockResolvedValueOnce(list(5))
      .mockResolvedValueOnce(Response.json({ deletedCount: 1 }))
      .mockResolvedValueOnce(list(6))
    vi.stubGlobal('fetch', request)
    vi.stubGlobal('alert', vi.fn())
    render(<Page />)
    fireEvent.click((await screen.findAllByRole('checkbox'))[0])
    expect(screen.getByText('2件選択中')).toBeInTheDocument()
    fireEvent.click(screen.getByText('次へ'))
    const second = await screen.findAllByRole('checkbox')
    second.forEach(box => expect(box).not.toBeChecked())
    expect(screen.queryByText(/選択項目を削除/)).toBeNull()
    fireEvent.click(second[1])
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'test' } })
    const filtered = await screen.findAllByRole('checkbox')
    filtered.forEach(box => expect(box).not.toBeChecked())
    expect(screen.getByText('前へ')).toBeDisabled()
    fireEvent.click(filtered[2])
    fireEvent.click(screen.getByText(/選択項目を削除/))
    expect(screen.getByRole('textbox')).toBeDisabled()
    expect(screen.getByRole('dialog')).toHaveTextContent('選択した1件')
    expect(screen.getByRole('dialog')).toHaveTextContent('この操作は取り消せません')
    fireEvent.click(screen.getByText('削除実行'))
    expect(request).toHaveBeenCalledWith('/api/admin/' + path, expect.objectContaining({
      method: 'DELETE', body: JSON.stringify({ [field]: [6] })
    }))
    await waitFor(() => expect(request).toHaveBeenCalledTimes(5))
    expect(screen.queryByText(/選択項目を削除/)).toBeNull()
  })

  it('前のページに戻ると選択が解除される', () => checkPreviousPage(Page, list))

  it('取得失敗時は前のページを操作できず、再試行で選択が復活しない', async () => {
    vi.stubGlobal('fetch', vi.fn()
      .mockResolvedValueOnce(list(1))
      .mockResolvedValueOnce(new Response(null, { status: 500 }))
      .mockResolvedValueOnce(list(1)))
    render(<Page />)
    fireEvent.click((await screen.findAllByRole('checkbox'))[1])
    fireEvent.click(screen.getByText('次へ'))
    await screen.findByRole('alert')
    expect(screen.queryByRole('checkbox')).toBeNull()
    fireEvent.click(screen.getByText('再試行'))
    expect((await screen.findAllByRole('checkbox'))[1]).not.toBeChecked()
  })

  it('全削除は確認文字列を要求し、キャンセル後は再入力が必要', async () => {
    const request = vi.fn().mockResolvedValueOnce(list(1))
      .mockResolvedValueOnce(Response.json({ deletedCount: 4 }))
      .mockResolvedValueOnce(list(5))
    vi.stubGlobal('fetch', request)
    vi.stubGlobal('alert', vi.fn())
    render(<Page />)
    fireEvent.click(await screen.findByText('全削除'))
    fireEvent.change(screen.getByPlaceholderText('全削除'), { target: { value: '全削除' } })
    fireEvent.click(screen.getByText('キャンセル'))
    fireEvent.click(screen.getByText('全削除'))
    expect(screen.getByText('全削除実行')).toBeDisabled()
    expect(screen.getByText(/全ユーザーの保有車両と整備記録をすべて削除/)).toBeVisible()
    expect(request).toHaveBeenCalledTimes(1)
    fireEvent.change(screen.getByPlaceholderText('全削除'), { target: { value: '全削除' } })
    fireEvent.click(screen.getByText('全削除実行'))
    await waitFor(() => expect(request).toHaveBeenCalledTimes(3))
    expect(request).toHaveBeenCalledWith('/api/admin/' + path + '/delete-all',
      expect.objectContaining({ method: 'DELETE', body: undefined }))
  })
})
