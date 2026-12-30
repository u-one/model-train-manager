import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { useVehicleActions } from '@/features/owned-vehicles/ui'
import VehicleActions from './VehicleActions'

afterEach(() => vi.unstubAllGlobals())

function Controls({ refresh }: { refresh: () => void }) {
  const actions = useVehicleActions(refresh)
  return <>
    <VehicleActions canConvert hasVehicles actions={actions} />
    {actions.selectMode && <button onClick={() => actions.toggleSelected(17)}>17番を選択</button>}
  </>
}

it('保有車両がない場合は全削除と変換を表示しない', () => {
  function Empty() {
    const actions = useVehicleActions(vi.fn())
    return <VehicleActions canConvert={false} hasVehicles={false} actions={actions} />
  }
  render(<Empty />)
  expect(screen.queryByRole('button')).toBeNull()
})

it('選択した車両だけを変換し、キャンセル後には確認文字を再入力させる', async () => {
  const refresh = vi.fn()
  const request = vi.fn().mockResolvedValue(Response.json({
    results: { convertedVehicleCount: 1, createdProductCount: 1, linkedExistingProductCount: 0, skipped: [] }
  }))
  vi.stubGlobal('fetch', request)
  vi.stubGlobal('alert', vi.fn())
  render(<Controls refresh={refresh} />)
  fireEvent.click(screen.getByText('独立車両を製品に変換'))
  expect(screen.getByText(/変換 \(0両/)).toBeDisabled()
  fireEvent.click(screen.getByText('選択をやめる'))
  fireEvent.click(screen.getByText('独立車両を製品に変換'))
  fireEvent.click(screen.getByText('17番を選択'))
  fireEvent.click(screen.getByText(/変換 \(1両/))
  fireEvent.change(screen.getByPlaceholderText('変換'), { target: { value: '変換' } })
  fireEvent.click(screen.getByText('キャンセル'))
  expect(request).not.toHaveBeenCalled()
  fireEvent.click(screen.getByText(/変換 \(1両/))
  expect(screen.getByText('変換実行')).toBeDisabled()
  fireEvent.change(screen.getByPlaceholderText('変換'), { target: { value: '変換' } })
  fireEvent.click(screen.getByText('変換実行'))
  await waitFor(() => expect(refresh).toHaveBeenCalledOnce())
  expect(request).toHaveBeenCalledExactlyOnceWith('/api/owned-vehicles/convert-to-products', expect.objectContaining({
    method: 'POST', body: JSON.stringify({ ownedVehicleIds: [17] })
  }))
  expect(screen.queryByText('選択をやめる')).toBeNull()
})

it('全削除は検索条件に関係なく全件が対象と明示し、確認後にのみ送信する', async () => {
  const refresh = vi.fn()
  const request = vi.fn().mockResolvedValue(Response.json({ deletedCount: 5, deletedMaintenanceRecords: 2 }))
  vi.stubGlobal('fetch', request)
  vi.stubGlobal('alert', vi.fn())
  render(<Controls refresh={refresh} />)
  fireEvent.click(screen.getByText('全削除'))
  expect(screen.getByText(/検索条件にかかわらず全件/)).toBeVisible()
  expect(screen.getByText('削除実行')).toBeDisabled()
  fireEvent.change(screen.getByPlaceholderText('全削除'), { target: { value: '全削除' } })
  fireEvent.click(screen.getByText('削除実行'))
  await waitFor(() => expect(refresh).toHaveBeenCalledOnce())
  expect(request).toHaveBeenCalledExactlyOnceWith('/api/owned-vehicles/delete-all', expect.objectContaining({ method: 'DELETE' }))
})
