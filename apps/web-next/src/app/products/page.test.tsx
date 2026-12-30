import { render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import ProductsPage from './page'

let email = 'a@example.test'
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }))
vi.mock('next-auth/react', () => ({ useSession: () => ({ data: { user: { email } } }) }))
vi.mock('@/components/TagFilter', () => ({ default: () => null }))

afterEach(() => vi.unstubAllGlobals())

it('一覧の利用者を切り替えると前の保有数を直ちに隠し、同じ検索条件で取り直す', async () => {
  const response = (ownedVehicles: number) => Response.json({
    products: [{
      id: 1, name: '製品', brand: 'KATO', type: 'SINGLE', imageUrls: [], priceIncludingTax: null,
      productTags: [], realVehicles: [], _count: { ownedVehicles }
    }]
  })
  const request = vi.fn().mockResolvedValueOnce(response(3)).mockResolvedValueOnce(response(7))
  vi.stubGlobal('fetch', request)
  const page = render(<ProductsPage />)
  await screen.findAllByText(/保有: 3/)
  email = 'b@example.test'
  page.rerender(<ProductsPage />)
  expect(screen.queryAllByText(/保有: 3/)).toHaveLength(0)
  await screen.findAllByText(/保有: 7/)
  expect(request.mock.calls[1][0]).toEqual(request.mock.calls[0][0])
  expect(request.mock.calls[0][1].signal.aborted).toBe(true)
})
