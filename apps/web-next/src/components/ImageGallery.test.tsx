import { fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import ImageGallery from './ImageGallery'

afterEach(() => vi.unstubAllGlobals())

it('外部画像とローカル画像の間を循環し、画像の削除後は拡大表示を閉じる', () => {
  const images = ['https://example.org/photo.jpg', '/uploads/products/2/car.png']
  const { rerender } = render(<ImageGallery images={images} />)
  fireEvent.click(screen.getByRole('button', { name: '画像 1' }))
  const viewer = screen.getByRole('dialog')
  fireEvent.keyDown(viewer, { key: 'ArrowLeft' })
  expect(within(viewer).getByRole('img')).toHaveAttribute('src', images[1])
  fireEvent.click(within(viewer).getByRole('button', { name: '次の画像' }))
  expect(within(viewer).getByRole('img')).toHaveAttribute('src', images[0])
  rerender(<ImageGallery images={images.slice(1)} />)
  expect(screen.queryByRole('dialog')).toBeNull()
})


it('空の一覧では何も表示せず、編集時は確認した画像だけ削除する', () => {
  const onDelete = vi.fn()
  vi.stubGlobal('confirm', vi.fn().mockReturnValueOnce(false).mockReturnValueOnce(true))
  const { container, rerender } = render(<ImageGallery images={[]} editable onDelete={onDelete} />)
  expect(container).toBeEmptyDOMElement()
  rerender(<ImageGallery images={['/a.png', '/b.png']} editable onDelete={onDelete} />)
  const button = screen.getByRole('button', { name: '画像 2 を削除' })
  fireEvent.click(button)
  expect(onDelete).not.toHaveBeenCalled()
  fireEvent.click(button)
  expect(onDelete).toHaveBeenCalledExactlyOnceWith('/b.png')
})

it('矢印キーと前ボタンで移動し、画像のクリックでは閉じず背景・Escape・閉じるボタンで閉じる', () => {
  render(<ImageGallery images={['/a.png', '/b.png']} />)
  const open = screen.getByRole('button', { name: '画像 1' })
  fireEvent.click(open)
  const dialog = screen.getByRole('dialog')
  fireEvent.keyDown(dialog, { key: 'ArrowRight' })
  expect(within(dialog).getByRole('img')).toHaveAttribute('src', '/b.png')
  fireEvent.click(screen.getByRole('button', { name: '前の画像' }))
  fireEvent.click(within(dialog).getByRole('img'))
  expect(within(dialog).getByRole('img')).toHaveAttribute('src', '/a.png')
  fireEvent.click(dialog)
  expect(screen.queryByRole('dialog')).toBeNull()
  fireEvent.click(open)
  fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
  expect(screen.queryByRole('dialog')).toBeNull()
  fireEvent.click(open)
  fireEvent.click(screen.getByRole('button', { name: '閉じる' }))
  expect(screen.queryByRole('dialog')).toBeNull()
})
