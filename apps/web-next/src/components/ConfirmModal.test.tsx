import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import ConfirmModal from './ConfirmModal'

it('文字列と要素の確認文を表示し、確認文字列が一致した場合だけ実行する', () => {
  const props = { isOpen: true, title: '削除', confirmText: '確認', onConfirm: vi.fn(), onCancel: vi.fn() }
  const { rerender } = render(<ConfirmModal {...props} message="全件を削除します" />)
  expect(screen.getByText('全件を削除します')).toBeInTheDocument()
  expect(screen.getByText('実行')).toBeDisabled()
  rerender(<ConfirmModal {...props} message={<strong>元に戻せません</strong>} />)
  expect(screen.getByText('元に戻せません')).toBeInTheDocument()
  fireEvent.change(screen.getByRole('textbox'), { target: { value: '確認' } })
  fireEvent.click(screen.getByText('実行'))
  expect(props.onConfirm).toHaveBeenCalledOnce()
})
