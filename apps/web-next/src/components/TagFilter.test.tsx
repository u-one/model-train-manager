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
