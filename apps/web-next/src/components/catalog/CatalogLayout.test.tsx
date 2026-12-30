import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import CatalogLayout from './CatalogLayout'

vi.mock('@/components/TagFilter', () => ({ default: () => null }))

it('タグなしの条件だけでもフィルタ適用を表示し、解除できる', () => {
  const filters = {
    search: '', brand: '', type: '', statusFilter: '', conditionFilter: '', independentFilter: '',
    showSetSingle: false, selectedTags: [], noTagsCategories: [], tagOperator: 'OR' as const
  }
  const props = { reset: vi.fn(), update: vi.fn(), children: null }
  const { rerender } = render(<CatalogLayout {...props} filters={filters} />)
  expect(screen.queryByText('フィルタをクリア')).toBeNull()
  rerender(<CatalogLayout {...props} filters={{ ...filters, noTagsCategories: ['company'] }} />)
  expect(screen.getByText('●')).toBeInTheDocument()
  fireEvent.click(screen.getByText('フィルタをクリア'))
  expect(props.reset).toHaveBeenCalledOnce()
})
