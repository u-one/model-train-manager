import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import type { ProductApiOutput } from '@/lib/contracts/api'
import ProductResults from './ProductResults'

const push = vi.hoisted(() => vi.fn())
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }))
vi.mock('next-auth/react', () => ({ useSession: () => ({ data: { user: {} } }) }))

it('製品の選択は取得中と表示切替後にも保持し、同じ件数の別ページを全選択にしない', () => {
  const products: ProductApiOutput[] = [{
    id: 1, name: '試験製品', brand: 'KATO', type: 'SINGLE', imageUrls: [], productCode: null,
    parentCode: null, releaseYear: null, priceExcludingTax: null, priceIncludingTax: null, janCode: null,
    description: null, tags: [], vehicleCount: 1, url: null, icon: null, createdByUserId: null,
    createdAt: '2026-01-01', updatedAt: '2026-01-01'
  }]
  const props = { products, refresh: vi.fn() }
  const { rerender } = render(<ProductResults {...props} viewMode="list" />)
  fireEvent.click(screen.getByLabelText('試験製品を選択'))
  rerender(<ProductResults refresh={props.refresh} viewMode="list" />)
  rerender(<ProductResults {...props} products={[{ ...products[0], id: 2 }]} viewMode="grid" />)
  expect(screen.getAllByRole('checkbox')[0]).not.toBeChecked()
  rerender(<ProductResults {...props} viewMode="grid" />)
  expect(screen.getByLabelText('試験製品を選択')).toBeChecked()
  const all = screen.getByRole('checkbox', { name: /全選択/ })
  fireEvent.click(all)
  expect(screen.getByLabelText('試験製品を選択')).not.toBeChecked()
  fireEvent.click(all)
  expect(screen.getByLabelText('試験製品を選択')).toBeChecked()
  fireEvent.click(screen.getByText('試験製品'))
  expect(push).toHaveBeenCalledWith('/products/1')
})
