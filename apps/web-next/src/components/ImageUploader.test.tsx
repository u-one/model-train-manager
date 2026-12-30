import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import ImageUploader from './ImageUploader'

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

it('画像削除で親フォームを送信せず、削除完了を通知する', async () => {
  vi.spyOn(window, 'confirm').mockReturnValue(true)
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ warning: 'ファイルが残っています' })))
  const submit = vi.fn((event: React.FormEvent) => event.preventDefault())
  const deleted = vi.fn()
  const url = '/uploads/owned-vehicles/1/check.png'
  render(<form onSubmit={submit}><ImageUploader entityType="owned-vehicle" entityId="1" currentImages={[url]} onDelete={deleted} /></form>)

  fireEvent.click(screen.getByRole('button', { name: '画像 1 を削除' }))

  expect(await screen.findByText('ファイルが残っています')).toBeVisible()
  expect(deleted).toHaveBeenCalledWith(url)
  expect(submit).not.toHaveBeenCalled()
})

function imageFile(name: string) {
  return new File(['image'], name, { type: 'image/png' })
}

it('完了通知を指定しない場合もアップロードと削除を実行できる', async () => {
  vi.spyOn(window, 'confirm').mockReturnValue(true)
  const request = vi.fn()
    .mockResolvedValueOnce(Response.json({ url: '/new.png' }))
    .mockResolvedValueOnce(new Response(null, { status: 204 }))
  vi.stubGlobal('fetch', request)
  const { container } = render(<ImageUploader entityType="product" entityId="1" currentImages={['/old.png']} />)
  const input = container.querySelector('input[type="file"]')!
  fireEvent.change(input, { target: { files: [imageFile('new.png')] } })
  await waitFor(() => expect(input).toBeEnabled())
  fireEvent.click(screen.getByRole('button', { name: '画像 1 を削除' }))
  await waitFor(() => expect(request).toHaveBeenCalledTimes(2))
  expect(screen.queryByText(/失敗しました/)).toBeNull()
})

it('通信がError以外の理由で拒否された場合も操作別のエラーを表示する', async () => {
  vi.spyOn(window, 'confirm').mockReturnValue(true)
  vi.spyOn(console, 'error').mockImplementation(() => {})
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue('offline'))
  const { container } = render(<ImageUploader entityType="product" entityId="1" currentImages={['/old.png']} />)
  const input = container.querySelector('input[type="file"]')!
  fireEvent.change(input, { target: { files: [imageFile('new.png')] } })
  expect(await screen.findByText('アップロードに失敗しました')).toBeVisible()
  expect(input).toBeEnabled()
  fireEvent.click(screen.getByRole('button', { name: '画像 1 を削除' }))
  expect(await screen.findByText('削除に失敗しました')).toBeVisible()
})

it('ドラッグ中の案内を切り替え、空のドロップは無視して残り枚数まで順番に送信する', async () => {
  const request = vi.fn()
    .mockResolvedValueOnce(Response.json({ url: '/a.png' }))
    .mockResolvedValueOnce(Response.json({ url: '/b.png' }))
  vi.stubGlobal('fetch', request)
  const complete = vi.fn()
  render(<ImageUploader entityType="product" entityId="42" currentImages={['/old.png']}
    maxFiles={3} onUploadComplete={complete} />)
  const area = screen.getByText('残り 2 枚アップロード可能')
  const hint = 'ファイルをドロップしてアップロード'
  fireEvent.dragEnter(area)
  expect(screen.getByText(hint)).toBeVisible()
  fireEvent.dragLeave(area)
  expect(screen.queryByText(hint)).toBeNull()
  fireEvent.drop(area, { dataTransfer: { files: [] } })
  expect(request).not.toHaveBeenCalled()

  fireEvent.dragOver(area)
  expect(screen.getByText(hint)).toBeVisible()
  const files = ['a.png', 'b.png', 'extra.png'].map(imageFile)
  fireEvent.drop(area, { dataTransfer: { files } })
  expect(screen.queryByText(hint)).toBeNull()
  await waitFor(() => expect(complete).toHaveBeenCalledExactlyOnceWith(['/a.png', '/b.png']))
  expect(request).toHaveBeenCalledTimes(2)
  request.mock.calls.forEach(([url, options], index) => {
    expect(url).toBe('/api/images/upload')
    expect(options.method).toBe('POST')
    expect(options.body.get('file').name).toBe(files[index].name)
    expect(options.body.get('entityType')).toBe('product')
    expect(options.body.get('entityId')).toBe('42')
  })
})

it('単一画像では1枚のみ送信し、完了通知の処理中は再選択できず、反映後はプレビューに切り替える', async () => {
  const request = vi.fn().mockResolvedValue(Response.json({ url: '/train.png' }))
  vi.stubGlobal('fetch', request)
  let finish!: () => void
  const pending = new Promise<void>(resolve => { finish = resolve })
  const complete = vi.fn(() => pending)
  const props = { entityType: 'product', entityId: '7', multiple: false, onUploadComplete: complete } as const
  const { container, rerender } = render(<ImageUploader {...props} />)
  const input = container.querySelector('input[type="file"]')!
  expect(input).not.toHaveAttribute('multiple')
  fireEvent.change(input, { target: { files: [imageFile('train.png'), imageFile('extra.png')] } })
  await waitFor(() => expect(complete).toHaveBeenCalledExactlyOnceWith(['/train.png']))
  expect(request).toHaveBeenCalledTimes(1)
  expect(input).toBeDisabled()
  expect(screen.getByText('アップロード中...')).toBeVisible()
  finish()
  await waitFor(() => expect(input).toBeEnabled())
  rerender(<ImageUploader {...props} currentImages={['/train.png']} />)
  expect(input).not.toBeInTheDocument()
  expect(screen.getByAltText('画像 1')).toHaveAttribute('src', '/train.png')
})

it('アップロード失敗時は理由を表示し、閉じて再試行できる', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  const request = vi.fn()
    .mockResolvedValueOnce(Response.json({ error: '画像が大きすぎます' }, { status: 413 }))
    .mockResolvedValueOnce(Response.json({}, { status: 500 }))
    .mockResolvedValueOnce(Response.json({ url: '/ok.png' }))
  vi.stubGlobal('fetch', request)
  const complete = vi.fn()
  const { container } = render(<ImageUploader entityType="product" entityId="1" onUploadComplete={complete} />)
  const input = container.querySelector('input[type="file"]')!
  const select = (name: string) => fireEvent.change(input, { target: { files: [imageFile(name)] } })
  select('large.png')
  expect(await screen.findByText('画像が大きすぎます')).toBeVisible()
  expect(input).toBeEnabled()
  fireEvent.click(screen.getByRole('button'))
  expect(screen.queryByText('画像が大きすぎます')).toBeNull()
  select('other.png')
  expect(await screen.findByText('アップロードに失敗しました')).toBeVisible()
  expect(complete).not.toHaveBeenCalled()
  select('ok.png')
  await waitFor(() => expect(complete).toHaveBeenCalledExactlyOnceWith(['/ok.png']))
  expect(screen.queryByText('アップロードに失敗しました')).toBeNull()
})

it('削除キャンセル時は送信せず、削除失敗時は親に通知せず画像を残す', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true)
  const request = vi.fn().mockResolvedValue(new Response(null, { status: 403 }))
  vi.stubGlobal('fetch', request)
  const deleted = vi.fn()
  const url = '/uploads/products/3/a b.png'
  render(<ImageUploader entityType="product" entityId="3" currentImages={[url]} maxFiles={1} onDelete={deleted} />)
  const button = screen.getByRole('button', { name: '画像 1 を削除' })
  fireEvent.click(button)
  expect(request).not.toHaveBeenCalled()
  fireEvent.click(button)
  expect(await screen.findByText('削除に失敗しました')).toBeVisible()
  expect(request).toHaveBeenCalledExactlyOnceWith(
    '/api/images/%2Fuploads%2Fproducts%2F3%2Fa%20b.png?entityType=product&entityId=3',
    { method: 'DELETE' }
  )
  expect(deleted).not.toHaveBeenCalled()
  expect(screen.getByAltText('画像 1')).toHaveAttribute('src', url)
})
