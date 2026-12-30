import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import Product from './products/[id]/page'
import Vehicle from './owned-vehicles/[id]/page'

const router = { push: vi.fn(), back: vi.fn() }
const request = vi.fn()
let viewer: string | null
let admin: boolean

vi.mock('next/navigation', () => ({ useRouter: () => router }))
vi.mock('next-auth/react', () => ({
  useSession: () => viewer
    ? { data: { user: { id: viewer } }, status: 'authenticated' }
    : { data: null, status: 'unauthenticated' }
}))
vi.mock('@/hooks/useAdmin', () => ({ useAdmin: () => ({ isAdmin: admin }) }))

beforeEach(() => {
  viewer = '4'
  admin = false
  router.push.mockClear()
  vi.stubGlobal('fetch', request.mockReset())
})
afterEach(() => vi.unstubAllGlobals())

const product = {
  id: 1, type: 'SINGLE', name: '単品', brand: 'メーカー', imageUrls: [], priceIncludingTax: 0,
  productTags: [], realVehicles: [], ownedVehicles: [{ id: 6, managementId: 'A6' }]
}
const vehicle = {
  id: 2, managementId: '車両2', imageUrls: [], maintenanceRecords: [],
  currentStatus: 'NORMAL', storageCondition: 'WITH_CASE', purchasePriceIncludingTax: 0
}
const params = (id: string) => Promise.resolve({ id })

it('未ログインの製品詳細には保有状況や編集操作を表示しない', async () => {
  viewer = null
  request.mockResolvedValueOnce(Response.json(product))
    .mockResolvedValueOnce(Response.json({ parentSets: [{ ...product, id: 3, name: '親セット' }] }))
  await act(async () => { render(<Product params={params('1')} />) })
  expect(await screen.findByText('親セット')).toBeInTheDocument()
  expect(request.mock.calls[1][0]).toBe('/api/products/1/parent-sets')
  expect(screen.queryByText('A6')).toBeNull()
  expect(screen.queryByText('編集')).toBeNull()
})

it('セット構成を取得し、一般ユーザーには編集と本人の保有状況を表示する', async () => {
  request.mockResolvedValueOnce(Response.json({ ...product, type: 'SET' }))
    .mockResolvedValueOnce(Response.json({ components: [] }))
  await act(async () => { render(<Product params={params('1')} />) })
  expect(await screen.findByText('セット構成車両 (0両)')).toBeInTheDocument()
  expect(request.mock.calls[1][0]).toBe('/api/products/1/set-components')
  expect(screen.getByText('A6')).toBeInTheDocument()
  expect(screen.getByText('¥0')).toBeInTheDocument()
  expect(screen.queryByText('削除')).toBeNull()
  fireEvent.click(screen.getByText('編集'))
  expect(router.push).toHaveBeenCalledWith('/products/1/edit')
})

it('管理者の製品削除は確認後だけ送信し、失敗時は再操作できる', async () => {
  admin = true
  vi.stubGlobal('confirm', vi.fn().mockReturnValueOnce(false).mockReturnValueOnce(true))
  vi.stubGlobal('alert', vi.fn())
  request.mockResolvedValueOnce(Response.json(product))
    .mockResolvedValueOnce(new Response(null, { status: 500 }))
    .mockResolvedValueOnce(new Response(null, { status: 403 }))
  await act(async () => { render(<Product params={params('1')} />) })
  const button = await screen.findByText('削除')
  fireEvent.click(button)
  expect(request).toHaveBeenCalledTimes(2)
  fireEvent.click(button)
  await waitFor(() => expect(button).toBeEnabled())
  expect(request).toHaveBeenLastCalledWith('/api/products/1', { method: 'DELETE', signal: expect.any(AbortSignal) })
  expect(alert).toHaveBeenCalledWith('削除に失敗しました')
  expect(router.push).not.toHaveBeenCalled()
})

it('未ログインでは保有車両を取得しない', async () => {
  viewer = null
  await act(async () => { render(<Vehicle params={params('2')} />) })
  await waitFor(() => expect(router.push).toHaveBeenCalledWith('/auth/signin'))
  expect(request).not.toHaveBeenCalled()
})

it.each([[401, '/auth/signin'], [404, '/owned-vehicles']] as const)('保有車両の%sで遷移する', async (status, path) => {
  request.mockResolvedValueOnce(new Response(null, { status }))
  await act(async () => { render(<Vehicle params={params('2')} />) })
  await waitFor(() => expect(router.push).toHaveBeenCalledWith(path))
})

it('独立車両の詳細と0円を表示し、整備記録も削除することを確認する', async () => {
  vi.stubGlobal('confirm', vi.fn(() => true))
  request.mockResolvedValueOnce(Response.json({ ...vehicle, independentVehicle: { name: '独立車両', productCode: 'C1' } }))
    .mockResolvedValueOnce(new Response(null, { status: 204 }))
  await act(async () => { render(<Vehicle params={params('2')} />) })
  expect(await screen.findByText('C1')).toBeInTheDocument()
  expect(screen.getByText('¥0')).toBeInTheDocument()
  fireEvent.click(screen.getByText('この情報で製品を作成'))
  expect(router.push).toHaveBeenCalledWith('/products/new?fromIndependent=2')
  fireEvent.click(screen.getByText('削除'))
  expect(confirm).toHaveBeenCalledWith(expect.stringContaining('整備記録'))
  expect(request).toHaveBeenLastCalledWith('/api/owned-vehicles/2', { method: 'DELETE', signal: expect.any(AbortSignal) })
  await waitFor(() => expect(router.push).toHaveBeenCalledWith('/owned-vehicles'))
})

it('利用者変更前の遅い応答によるリダイレクトを防ぐ', async () => {
  let finish!: (response: Response) => void
  request.mockReturnValueOnce(new Promise<Response>(resolve => { finish = resolve }))
    .mockResolvedValueOnce(Response.json({ ...vehicle, product }))
  const route = params('2')
  const view = await act(async () => render(<Vehicle params={route} />))
  await waitFor(() => expect(request).toHaveBeenCalledTimes(1))
  viewer = '5'
  view.rerender(<Vehicle params={route} />)
  expect(await screen.findByText('製品ページを表示 →')).toHaveAttribute('href', '/products/1')
  expect(request.mock.calls[0][1].signal.aborted).toBe(true)
  await act(async () => finish(new Response(null, { status: 401 })))
  expect(router.push).not.toHaveBeenCalled()
})


it.each([
  { notes: '一般の内容', maintenanceNotes: '整備の内容' },
  { notes: '', maintenanceNotes: '整備の内容' },
  { notes: '一般の内容', maintenanceNotes: '' }
])('購入情報と入力済みのメモだけを表示する $notes $maintenanceNotes', async notes => {
  request.mockResolvedValueOnce(Response.json({
    ...vehicle, product, ...notes, purchaseCondition: 'USED',
    purchaseDate: '2026-01-20T12:00:00Z', purchasePriceIncludingTax: null
  }))
  await act(async () => { render(<Vehicle params={params('2')} />) })
  expect(await screen.findByText('中古')).toBeVisible()
  expect(screen.getByText(new Date('2026-01-20T12:00:00Z').toLocaleDateString('ja-JP'))).toBeVisible()
  expect(screen.queryByText('¥0')).toBeNull()
  expect(!!screen.queryByText('一般の内容')).toBe(Boolean(notes.notes))
  expect(!!screen.queryByText('整備の内容')).toBe(Boolean(notes.maintenanceNotes))
})
