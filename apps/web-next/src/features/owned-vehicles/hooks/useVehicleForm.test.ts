import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { useVehicleForm } from './useVehicleForm'

const router = vi.hoisted(() => ({ push: vi.fn() }))
vi.mock('next/navigation', () => ({ useRouter: () => router }))

afterEach(() => {
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

it('新規登録では製品候補だけを読み込む', async () => {
  const request = vi.fn().mockResolvedValue(Response.json({ products: [{ id: 22 }] }))
  vi.stubGlobal('fetch', request)
  const { result } = renderHook(() => useVehicleForm())
  await waitFor(() => expect(result.current.loading).toBe(false))
  expect(request).toHaveBeenCalledExactlyOnceWith('/api/products?limit=1000', expect.anything())
  expect(result.current.products).toEqual([{ id: 22 }])
})

it('編集では製品候補の取得が失敗しても本人の車両と画像を復元する', async () => {
  const vehicle = { id: 1, managementId: 'abc', imageUrls: ['a.jpg'] }
  vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(Response.json(vehicle))
    .mockResolvedValueOnce(new Response(null, { status: 500 })))
  const { result } = renderHook(() => useVehicleForm('1'))
  await waitFor(() => expect(result.current.loading).toBe(false))
  expect(result.current.form.getValues('managementId')).toBe('abc')
  expect(result.current.products).toEqual([])
  expect(result.current.imageUrls).toEqual(vehicle.imageUrls)
})

it.each([[401, '/auth/signin'], [404, '/owned-vehicles']] as const)('編集対象の取得失敗 %i を処理する', async (status, path) => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(new Response(null, { status }))
    .mockResolvedValueOnce(Response.json({ products: [] })))
  renderHook(() => useVehicleForm('1'))
  await waitFor(() => expect(router.push).toHaveBeenCalledExactlyOnceWith(path))
})

it('画面から離れた後に古い応答が届いても遷移しない', async () => {
  let finish!: (response: Response) => void
  const request = vi.fn().mockReturnValueOnce(new Promise(resolve => { finish = resolve }))
    .mockResolvedValueOnce(Response.json({ products: [] }))
  vi.stubGlobal('fetch', request)
  const { unmount } = renderHook(() => useVehicleForm('1'))
  unmount()
  await act(async () => { finish(new Response(null, { status: 401 })) })
  expect(request.mock.calls[0][1].signal.aborted).toBe(true)
  expect(request.mock.calls[1][1].signal.aborted).toBe(true)
  expect(router.push).not.toHaveBeenCalled()
})
