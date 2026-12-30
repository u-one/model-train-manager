import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import ProductListItem from './ProductListItem'

it('両レイアウトで0円と先頭3タグを表示し、残数はデスクトップだけに表示する', () => {
  const onClick = vi.fn()
  const product = {
    id: 1, name: '列車', brand: 'KATO', productCode: '001', type: 'SINGLE' as const,
    priceIncludingTax: 0, imageUrls: [], _count: { ownedVehicles: 2 },
    productTags: [1, 2, 3, 4].map(id => ({ tag: { id, name: 'タグ' + id, category: 'company' } }))
  }
  const { rerender } = render(<ProductListItem product={product} onClick={onClick} />)
  for (const label of ['¥0', 'タグ3', '保有: 2', '001']) {
    expect(screen.getAllByText(label)).toHaveLength(2)
  }
  expect(screen.queryByText('タグ4')).toBeNull()
  expect(screen.getByText('+1')).toBeVisible()
  fireEvent.click(screen.getAllByText('列車')[0])
  expect(onClick).toHaveBeenCalledOnce()
  rerender(<ProductListItem product={{
    ...product, priceIncludingTax: null, productTags: undefined, _count: { ownedVehicles: 0 }
  }} />)
  expect(screen.queryByText(/保有:|¥|タグ|[+]1/)).toBeNull()
})
