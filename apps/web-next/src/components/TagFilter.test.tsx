import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import TagFilter from './TagFilter'

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

function setup(response: Response) {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response))
  const onTagsChange = vi.fn()
  const onNoTagsCategoriesChange = vi.fn()
  render(<TagFilter selectedTags={[2]} operator="AND" noTagsCategories={['vehicle_type', 'company']}
    onTagsChange={onTagsChange} onOperatorChange={vi.fn()} onNoTagsCategoriesChange={onNoTagsCategoriesChange} />)
  return { onTagsChange, onNoTagsCategoriesChange }
}

it('タグを選択したカテゴリだけ「なし」を解除する', async () => {
  const { onTagsChange, onNoTagsCategoriesChange } = setup(Response.json({
    categories: [{ category: 'vehicle_type', count: 1 }],
    tags: [{ id: 7, category: 'vehicle_type', name: '電車' }]
  }))
  fireEvent.click(await screen.findByText('電車'))
  expect(onTagsChange).toHaveBeenCalledWith([2, 7])
  expect(onNoTagsCategoriesChange).toHaveBeenCalledWith(['company'])
})

it.each([200, 503])('タグ一覧が空または取得失敗でも既存の選択を変更しない %i', async status => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  const { onTagsChange } = setup(Response.json({}, { status }))
  await screen.findByText('タグで絞り込み')
  expect(onTagsChange).not.toHaveBeenCalled()
})


it('「なし」はそのカテゴリのタグだけを外し、再選択すると条件を解除する', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({
    categories: [{ category: 'vehicle_type' }, { category: 'other' }],
    tags: [{ id: 7, category: 'vehicle_type', name: '電車' }, { id: 2, category: 'other', name: '限定' }]
  })))
  const callbacks = { onTagsChange: vi.fn(), onNoTagsCategoriesChange: vi.fn(), onOperatorChange: vi.fn() }
  const { rerender } = render(<TagFilter {...callbacks} selectedTags={[7, 2]} operator="OR" noTagsCategories={[]} />)
  expect(await screen.findByText(/いずれかに一致/)).toBeVisible()
  fireEvent.click(screen.getByText('AND'))
  expect(callbacks.onOperatorChange).toHaveBeenCalledWith('AND')
  rerender(<TagFilter {...callbacks} selectedTags={[7, 2]} operator="AND" noTagsCategories={[]} />)
  expect(screen.getByText(/すべてに一致/)).toBeVisible()
  fireEvent.click(screen.getByLabelText(/車種が未設定/))
  expect(callbacks.onNoTagsCategoriesChange).toHaveBeenCalledWith(['vehicle_type'])
  expect(callbacks.onTagsChange).toHaveBeenCalledWith([2])
  rerender(<TagFilter {...callbacks} selectedTags={[2]} operator="AND" noTagsCategories={['vehicle_type']} />)
  fireEvent.click(screen.getByLabelText(/車種が未設定/))
  expect(callbacks.onNoTagsCategoriesChange).toHaveBeenLastCalledWith([])
  fireEvent.click(screen.getByText('other'))
  expect(screen.queryByText('限定')).toBeNull()
  fireEvent.click(screen.getByText('other'))
  fireEvent.click(screen.getByText('限定'))
  expect(callbacks.onTagsChange).toHaveBeenLastCalledWith([])
  fireEvent.click(screen.getByText('クリア (2)'))
  expect(callbacks.onNoTagsCategoriesChange).toHaveBeenCalledTimes(3)
  expect(callbacks.onTagsChange).toHaveBeenCalledTimes(3)
})
