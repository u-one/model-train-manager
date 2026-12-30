import { act, renderHook } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { defaultOwnedVehicleValues } from '@/lib/validations/owned-vehicle'
import { useVehicleCreate } from './useVehicleCreate'

const input = { ...defaultOwnedVehicleValues, productId: 2 }

afterEach(() => { vi.unstubAllGlobals() })

it('登録エラーを通知し、再送で登録した車両にだけ画像を保存する', async () => {
  const request = vi.fn().mockResolvedValueOnce(Response.json({ error: '製品なし' }, { status: 404 }))
    .mockResolvedValueOnce(Response.json({ id: 3 }))
    .mockResolvedValueOnce(Response.json({ error: '保存失敗' }, { status: 400 }))
    .mockResolvedValueOnce(Response.json({}))
  vi.stubGlobal('fetch', request)
  vi.stubGlobal('alert', vi.fn())
  const { result } = renderHook(() => useVehicleCreate([]))
  await result.current.persistImageUrls([])
  expect(request).not.toHaveBeenCalled()
  await act(async () => result.current.onSubmit(input))
  expect(alert).toHaveBeenCalledExactlyOnceWith('製品なし')
  await act(async () => result.current.onSubmit(input))
  expect(result.current.createdVehicleId).toBe(3)
  await result.current.onSubmit(input)
  await expect(result.current.persistImageUrls(['a.jpg'])).rejects.toThrow('保存失敗')
  await result.current.persistImageUrls(['a.jpg'])
  expect(request).toHaveBeenCalledTimes(4)
  expect(request).toHaveBeenLastCalledWith('/api/owned-vehicles/3', expect.objectContaining({
    method: 'PATCH', body: JSON.stringify({ imageUrls: ['a.jpg'] })
  }))
})

it('二重送信を防ぎ、画面を離れた後のエラーは通知しない', async () => {
  let finish!: (response: Response) => void
  const request = vi.fn().mockReturnValue(new Promise(resolve => { finish = resolve }))
  vi.stubGlobal('fetch', request)
  vi.stubGlobal('alert', vi.fn())
  const { result, unmount } = renderHook(() => useVehicleCreate([]))
  const pending = result.current.onSubmit(input)
  await result.current.onSubmit(input)
  expect(request).toHaveBeenCalledTimes(1)
  unmount()
  finish(Response.json({ error: '失敗' }, { status: 500 }))
  await pending
  expect(request.mock.calls[0][1].signal.aborted).toBe(true)
  expect(alert).not.toHaveBeenCalled()
})
