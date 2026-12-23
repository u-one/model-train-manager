import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { useCatalogList } from './useCatalogList'

afterEach(() => vi.unstubAllGlobals())

it.each(['products', 'owned-vehicles'] as const)('%s は検索で先頭に戻り古い結果を破棄する', async kind => {
  let resolveOld!: (response: Response) => void
  const request = vi.fn().mockResolvedValue(Response.json({ version: 3 }))
    .mockResolvedValueOnce(Response.json({ version: 1 }))
    .mockImplementationOnce(() => new Promise<Response>(resolve => { resolveOld = resolve }))
  vi.stubGlobal('fetch', request)
  const { result } = renderHook(() => useCatalogList(kind, 'owner'))
  await waitFor(() => expect(result.current.loading).toBe(false))
  act(() => result.current.setPage(3))
  act(() => result.current.update({ search: 'KATO', selectedTags: [2, 3], tagOperator: 'AND' }))
  const params = new URL(request.mock.calls[2][0], 'http://localhost').searchParams
  expect(Object.fromEntries(params)).toMatchObject({ page: '1', tags: '2,3', tag_operator: 'AND', search: 'KATO' })
  expect(request.mock.calls[1][1].signal.aborted).toBe(true)
  await waitFor(() => expect(result.current.loading).toBe(false))
  await act(async () => resolveOld(Response.json({ version: 2 })))
  expect(result.current.data).toEqual({ version: 3 })
})

it('未認証時は取得せず、ログアウト時は前の所有者の結果を表示しない', async () => {
  const request = vi.fn().mockResolvedValue(Response.json({ ownedVehicles: [{ id: 1 }] }))
  vi.stubGlobal('fetch', request)
  const { result, rerender } = renderHook(owner => useCatalogList('owned-vehicles', owner), { initialProps: '' })
  expect(request).not.toHaveBeenCalled()
  rerender('owner')
  await waitFor(() => expect(result.current.data).toBeDefined())
  rerender('')
  expect(result.current.data).toBeUndefined()
})
