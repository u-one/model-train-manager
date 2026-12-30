import { fireEvent, render, screen, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import ImageGallery from './ImageGallery'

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
