import { act, renderHook } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { defaultOwnedVehicleValues } from '@/lib/validations/owned-vehicle'
import { useVehicleUpdate } from './useVehicleUpdate'

const push = vi.hoisted(() => vi.fn())
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }))

afterEach(() => {
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

it.each([200, 500])('編集画面を離れた後の応答 %i で移動・通知しない', async status => {
  let finish!: (value: Response) => void
  vi.stubGlobal('fetch', () => new Promise<Response>(resolve => { finish = resolve }))
  vi.stubGlobal('alert', vi.fn())
  const { result, unmount } = renderHook(() => useVehicleUpdate('1', []))
  const saved = result.current({ ...defaultOwnedVehicleValues, productId: 1 })
  unmount()
  await act(async () => {
    finish(Response.json({ error: '失敗' }, { status }))
    await saved
  })
  expect(push).not.toHaveBeenCalled()
  expect(alert).not.toHaveBeenCalled()
})

it('更新エラーを通知し、再送が成功したときだけ詳細に戻る', async () => {
  const request = vi.fn().mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValueOnce(Response.json({ error: '製品がありません' }, { status: 404 }))
    .mockResolvedValueOnce(Response.json({ id: 1 }))
  vi.stubGlobal('fetch', request)
  vi.stubGlobal('alert', vi.fn())
  const log = vi.spyOn(console, 'error').mockImplementation(() => {})
  try {
    const { result } = renderHook(() => useVehicleUpdate('1', []))
    const data = { ...defaultOwnedVehicleValues, productId: 1 }
    await result.current(data)
    expect(alert).toHaveBeenCalledWith('保有車両の更新に失敗しました')
    await result.current(data)
    expect(alert).toHaveBeenLastCalledWith('製品がありません')
    expect(push).not.toHaveBeenCalled()
    await result.current(data)
    expect(push).toHaveBeenCalledExactlyOnceWith('/owned-vehicles/1')
  } finally {
    log.mockRestore()
  }
})

it('別車両への移動で更新要求が中断された場合はエラー通知も遷移もしない', async () => {
  vi.stubGlobal('alert', vi.fn())
  vi.stubGlobal('fetch', (_url: string, { signal }: { signal: AbortSignal }) =>
    new Promise<Response>((_, reject) => {
      signal.addEventListener('abort', () => reject(signal.reason), { once: true })
    }))
  const { result, rerender } = renderHook(id => useVehicleUpdate(id, []), { initialProps: '1' })
  const saving = result.current({ ...defaultOwnedVehicleValues, productId: 1 })
  rerender('2')
  await saving
  expect(alert).not.toHaveBeenCalled()
  expect(push).not.toHaveBeenCalled()
})
