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
