import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import CatalogLayout from './CatalogLayout'

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({
    categories: [{ category: 'company', count: 1 }],
    tags: [{ id: 4, category: 'company', name: 'JR' }]
  })))
})
afterEach(() => vi.unstubAllGlobals())

const filters = {
  search: '', brand: '', type: '', statusFilter: '', conditionFilter: '', independentFilter: '',
  showSetSingle: false, selectedTags: [], noTagsCategories: [], tagOperator: 'OR' as const
}

it('タグなしの条件だけでもフィルタ適用を表示し、解除できる', async () => {
  const props = { reset: vi.fn(), update: vi.fn(), children: null }
  const { rerender } = render(<CatalogLayout {...props} filters={filters} />)
  expect(screen.queryByText('フィルタをクリア')).toBeNull()
  rerender(<CatalogLayout {...props} filters={{ ...filters, noTagsCategories: ['company'] }} />)
  expect(screen.getByText('●')).toBeInTheDocument()
  fireEvent.click(screen.getByText('フィルタをクリア'))
  expect(props.reset).toHaveBeenCalledOnce()
  await screen.findByText('JR')
})


it('保有車両の検索条件とタグの組み合わせを更新し、モバイルのフィルタを閉じる', async () => {
  const update = vi.fn()
  render(<CatalogLayout owned filters={filters} update={update} reset={vi.fn()}>結果</CatalogLayout>)
  fireEvent.click(screen.getByText('フィルタ'))
  expect(screen.getByRole('complementary')).toHaveClass('block')
  fireEvent.change(screen.getByPlaceholderText('管理ID・車両名で検索'), { target: { value: 'A17' } })
  const [status, condition, independent] = screen.getAllByRole('combobox')
  fireEvent.change(status, { target: { value: 'BROKEN' } })
  fireEvent.change(condition, { target: { value: 'WITH_CASE' } })
  fireEvent.change(independent, { target: { value: 'true' } })
  expect(screen.queryByText('モデモ')).toBeNull()
  fireEvent.click(screen.getByLabelText('KATO'))
  fireEvent.click(screen.getByLabelText('セット単品'))
  fireEvent.click(await screen.findByText('JR'))
  fireEvent.click(screen.getByText('AND'))
  fireEvent.click(screen.getByText('なし'))
  expect(update.mock.calls).toEqual([
    [{ search: 'A17' }], [{ statusFilter: 'BROKEN' }], [{ conditionFilter: 'WITH_CASE' }],
    [{ independentFilter: 'true' }], [{ brand: 'KATO' }], [{ type: 'SET_SINGLE' }],
    [{ selectedTags: [4] }], [{ tagOperator: 'AND' }], [{ noTagsCategories: ['company'] }], [{ selectedTags: [] }]
  ])
  fireEvent.click(screen.getByText('フィルタを閉じる'))
  expect(screen.getByRole('complementary')).toHaveClass('hidden')
})

it('製品ではセット単品の表示を種別選択と独立に切り替える', async () => {
  const update = vi.fn()
  render(<CatalogLayout filters={{ ...filters, type: 'SINGLE', showSetSingle: true }} update={update} reset={vi.fn()}>
    結果
  </CatalogLayout>)
  expect(screen.getByLabelText('セット単品')).toBeChecked()
  fireEvent.click(screen.getByLabelText('セット単品'))
  fireEvent.click(screen.getByLabelText('単品'))
  fireEvent.click(screen.getByLabelText('セット'))
  expect(update.mock.calls).toEqual([[{ showSetSingle: false }], [{ type: '' }], [{ type: 'SET' }]])
  await screen.findByText('JR')
})
