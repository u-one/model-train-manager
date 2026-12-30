import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { UseFormReturn } from 'react-hook-form'
import type { ProductFormData } from '@/lib/validations/product'
import NewProductPage from './new/page'
import EditProductPage from './[id]/edit/page'

const router = { push: vi.fn(), back: vi.fn() }
const request = vi.fn()
let search: URLSearchParams
let viewer: string | null
vi.mock('next-auth/react', () => ({
  useSession: () => viewer
    ? { data: { user: { id: viewer } }, status: 'authenticated' }
    : { data: null, status: 'loading' }
}))
vi.mock('next/navigation', () => ({ useRouter: () => router, useSearchParams: () => search }))
vi.mock('@/components/products/ProductFormFields', () => ({
  default: ({ form }: { form: UseFormReturn<ProductFormData> }) => (
    <>
      <input aria-label="メーカー" {...form.register('brand')} />
      <input aria-label="名称" {...form.register('name')} />
    </>
  )
}))

beforeEach(() => {
  viewer = '1'
  search = new URLSearchParams()
  router.push.mockReset()
  vi.stubGlobal('fetch', request.mockReset())
  vi.stubGlobal('alert', vi.fn())
})
afterEach(() => vi.unstubAllGlobals())

it('独立車両の情報を読み込み、リンク指定を製品と一緒に保存する', async () => {
  search.set('fromIndependent', '8')
  request.mockResolvedValueOnce(Response.json({ independentVehicle: { brand: 'KATO', name: '列車' } }))
    .mockResolvedValueOnce(Response.json({ id: 3 }))
  render(<NewProductPage />)
  await screen.findByDisplayValue('列車')
  fireEvent.click(screen.getByText('製品を作成'))
  await waitFor(() => expect(router.push).toHaveBeenCalledWith('/owned-vehicles/8'))
  expect(request.mock.calls[1][0]).toBe('/api/products')
  expect(JSON.parse(request.mock.calls[1][1].body)).toMatchObject({ brand: 'KATO', name: '列車', linkOwnedVehicleId: 8 })
})

it('セット構成の新規登録で種別、親品番、親IDを引き継ぐ', async () => {
  search = new URLSearchParams('type=SET_SINGLE&parentCode=A&parentSetId=2&brand=ABC')
  request.mockResolvedValueOnce(Response.json({ id: 9 }))
  render(<NewProductPage />)
  fireEvent.change(screen.getByLabelText('名称'), { target: { value: '先頭車' } })
  fireEvent.click(screen.getByText('製品を作成'))
  await waitFor(() => expect(router.push).toHaveBeenCalledWith('/products/9'))
  expect(JSON.parse(request.mock.calls[0][1].body)).toMatchObject({
    type: 'SET_SINGLE', parentCode: 'A', setProductIds: [2], brand: 'ABC'
  })
})

it('編集時にタグと画像を保持し、更新失敗後も再送できる', async () => {
  request.mockResolvedValueOnce(Response.json({
    id: 1, brand: 'ABC', name: '列車', type: 'SINGLE', imageUrls: ['a'], productTags: [{ tagId: 2 }]
  })).mockResolvedValueOnce(Response.json({ error: '失敗' }, { status: 409 }))
    .mockResolvedValueOnce(Response.json({ id: 1 }))
  await act(async () => { render(<EditProductPage params={Promise.resolve({ id: '1' })} />) })
  const button = screen.getByRole('button', { name: /更新/ })
  fireEvent.click(button)
  await waitFor(() => expect(alert).toHaveBeenCalledWith('失敗'))
  expect(router.push).not.toHaveBeenCalled()
  fireEvent.click(button)
  await waitFor(() => expect(router.push).toHaveBeenCalledWith('/products/1'))
  expect(request.mock.calls[2][1].method).toBe('PUT')
  expect(JSON.parse(request.mock.calls[2][1].body)).toMatchObject({ tagIds: [2], imageUrls: ['a'] })
})

it('独立車両の応答が遅れても入力済みの名称は保持する', async () => {
  search.set('fromIndependent', '8')
  let complete!: (response: Response) => void
  request.mockReturnValueOnce(new Promise<Response>(resolve => { complete = resolve }))
  render(<NewProductPage />)
  fireEvent.change(screen.getByLabelText('名称'), { target: { value: '入力済み' } })
  await act(async () => {
    complete(Response.json({ independentVehicle: { brand: 'メーカー', name: '取得値' } }))
  })
  expect(screen.getByLabelText('名称')).toHaveValue('入力済み')
  expect(screen.getByLabelText('メーカー')).toHaveValue('メーカー')
})

it.each([201, 409])('新規登録画面を離れた後に届いた応答 %i で遷移・通知しない', async status => {
  let complete!: (response: Response) => void
  request.mockReturnValueOnce(new Promise<Response>(resolve => { complete = resolve }))
  const page = render(<NewProductPage />)
  fireEvent.change(screen.getByLabelText('メーカー'), { target: { value: 'ABC' } })
  fireEvent.change(screen.getByLabelText('名称'), { target: { value: '列車' } })
  fireEvent.click(screen.getByText('製品を作成'))
  await waitFor(() => expect(request).toHaveBeenCalledTimes(1))
  page.unmount()
  expect(request.mock.calls[0][1].signal.aborted).toBe(true)
  await act(async () => { complete(Response.json({ id: 3 }, { status })) })
  expect(router.push).not.toHaveBeenCalled()
  expect(alert).not.toHaveBeenCalled()
})

it('セッション確定前は独立車両を取得せず、利用者変更時は前の入力を破棄する', async () => {
  viewer = null
  search.set('fromIndependent', '5')
  request.mockResolvedValueOnce(Response.json({ independentVehicle: { name: '本人の列車' } }))
    .mockResolvedValueOnce(new Response(null, { status: 404 }))
  const page = render(<NewProductPage />)
  expect(request).not.toHaveBeenCalled()
  viewer = '1'
  page.rerender(<NewProductPage />)
  await screen.findByDisplayValue('本人の列車')
  viewer = '2'
  await act(async () => { page.rerender(<NewProductPage />) })
  expect(screen.getByLabelText('名称')).toHaveValue('')
  expect(request).toHaveBeenCalledTimes(2)
})


it.each(['404', 'offline'])('編集用データの取得失敗時に一覧へ戻る %s', async mode => {
  if (mode === '404') request.mockResolvedValueOnce(new Response(null, { status: 404 }))
  else request.mockRejectedValueOnce(new Error('offline'))
  const log = vi.spyOn(console, 'error').mockImplementation(() => {})
  try {
    await act(async () => { render(<EditProductPage params={Promise.resolve({ id: '1' })} />) })
    expect(router.push).toHaveBeenCalledExactlyOnceWith('/products')
    expect(screen.queryByLabelText('名称')).toBeNull()
  } finally {
    log.mockRestore()
  }
})

it.each(['response', 'json', 'error'])('編集対象の変更後に古い取得結果を無視する %s', async phase => {
  let finish!: (response: Response) => void
  let fail!: (error: Error) => void
  const pending = new Promise<Response>((resolve, reject) => { finish = resolve; fail = reject })
  if (phase === 'json') request.mockResolvedValueOnce({ ok: true, json: () => pending.then(response => response.json()) })
  else request.mockReturnValueOnce(pending)
  request.mockResolvedValueOnce(Response.json({ id: 2, name: '新製品', type: 'SINGLE', brand: 'ABC' }))
  const page = await act(async () => render(<EditProductPage params={Promise.resolve({ id: '1' })} />))
  await act(async () => { page.rerender(<EditProductPage params={Promise.resolve({ id: '2' })} />) })
  expect(request.mock.calls[0][1].signal.aborted).toBe(true)
  await act(async () => {
    if (phase === 'error') fail(new Error('offline'))
    else finish(Response.json({ name: '旧製品' }, { status: phase === 'response' ? 404 : 200 }))
  })
  expect(screen.getByLabelText('名称')).toHaveValue('新製品')
  expect(router.push).not.toHaveBeenCalled()
})
