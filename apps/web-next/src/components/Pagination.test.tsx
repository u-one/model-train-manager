import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import Pagination from './Pagination'

it('1ページでは非表示、端では範囲外の移動を禁止する', () => {
  const onPageChange = vi.fn()
  const { rerender } = render(<Pagination currentPage={1} totalPages={1} onPageChange={onPageChange} />)
  expect(screen.queryByRole('button')).toBeNull()
  rerender(<Pagination currentPage={1} totalPages={4} onPageChange={onPageChange} />)
  expect(screen.getByText('««')).toBeDisabled()
  expect(screen.getByText('‹')).toBeDisabled()
  expect(screen.queryByText('...')).toBeNull()
  fireEvent.click(screen.getByText('›'))
  expect(onPageChange).toHaveBeenCalledWith(2)
  rerender(<Pagination currentPage={4} totalPages={4} onPageChange={onPageChange} />)
  expect(screen.getByText('»»')).toBeDisabled()
  expect(screen.getByText('›')).toBeDisabled()
  fireEvent.click(screen.getByText('‹'))
  expect(onPageChange).toHaveBeenCalledWith(3)
})

it('現在ページの前後2つと両端を表示し、間の範囲を省略する', () => {
  const onPageChange = vi.fn()
  render(<Pagination currentPage={6} totalPages={11} onPageChange={onPageChange} />)
  expect(screen.getAllByText('...')).toHaveLength(2)
  expect(screen.getAllByRole('button').map(button => button.textContent)).toEqual(
    ['««', '‹', '1', '4', '5', '6', '7', '8', '11', '›', '»»']
  )
  for (const label of ['««', '8', '»»']) fireEvent.click(screen.getByText(label))
  expect(onPageChange.mock.calls).toEqual([[1], [8], [11]])
})
