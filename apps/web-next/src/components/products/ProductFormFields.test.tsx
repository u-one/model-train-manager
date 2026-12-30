import { useState } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { useForm } from 'react-hook-form'
import { afterEach, expect, it, vi } from 'vitest'
import { defaultProductValues, type ProductFormData } from '@/lib/validations/product'
import ProductFormFields from './ProductFormFields'

function Form() {
  const form = useForm<ProductFormData>({ defaultValues: defaultProductValues })
  const [selectedTags, onTagsChange] = useState<number[]>([])
  return <ProductFormFields form={form} imageUrls={[]} onImageUrlsChange={vi.fn()}
    selectedTags={selectedTags} onTagsChange={onTagsChange} />
}

afterEach(() => vi.unstubAllGlobals())

it('種別に応じて親品番と価格欄が切り替わり、実車行を追加・削除できる', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ tags: [] })))
  render(<Form />)
  expect(screen.queryByLabelText('親セット品番')).toBeNull()
  fireEvent.change(screen.getByLabelText(/タイプ/), { target: { value: 'SET_SINGLE' } })
  expect(screen.getByLabelText('親セット品番')).toBeInTheDocument()
  for (const price of screen.getAllByPlaceholderText('親セット価格に含まれます')) expect(price).toBeDisabled()
  fireEvent.click(screen.getByText('実車情報追加'))
  expect(screen.getByLabelText('実車情報 1 形式')).toBeInTheDocument()
  fireEvent.click(screen.getByText('削除'))
  expect(screen.queryByLabelText('実車情報 1 形式')).toBeNull()
  await screen.findByText('タグ')
})

it('タグの展開・折り畳みと選択・一括解除ができる', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({
    tags: [{ id: 5, name: '列車タグ', category: 'sample' }], categories: [{ category: 'sample', count: 1 }]
  })))
  render(<Form />)
  fireEvent.click(await screen.findByRole('checkbox', { name: '列車タグ' }))
  fireEvent.click(screen.getByText('1選択中'))
  expect(screen.queryByRole('checkbox', { name: '列車タグ' })).toBeNull()
  fireEvent.click(screen.getByText('1選択中'))
  expect(screen.getByRole('checkbox', { name: '列車タグ' })).toBeChecked()
  fireEvent.click(screen.getByText('クリア (1)'))
  expect(screen.getByRole('checkbox', { name: '列車タグ' })).not.toBeChecked()
})
