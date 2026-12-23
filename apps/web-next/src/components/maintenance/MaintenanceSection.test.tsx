import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import MaintenanceSection from './MaintenanceSection'

afterEach(() => vi.unstubAllGlobals())

it('追加後は整備日降順、同日はID降順に並ぶ', async () => {
  const record = {
    id: 1, ownedVehicleId: 3, content: '整備A', maintenanceDate: '2026-05-01',
    createdAt: '2026-05-01', updatedAt: '2026-05-01'
  }
  const request = vi.fn().mockResolvedValue(Response.json({ ...record, id: 3, content: '整備C' }))
  vi.stubGlobal('fetch', request)
  render(<MaintenanceSection vehicleId={3} initialRecords={[
    { ...record, id: 2, content: '整備B', maintenanceDate: '2026-06-01' }, record
  ]} />)
  fireEvent.change(screen.getByLabelText('整備日'), { target: { value: '2026-05-01' } })
  fireEvent.change(screen.getByLabelText('整備内容'), { target: { value: '整備C' } })
  fireEvent.click(screen.getByText('追加'))
  await screen.findByText('整備C')
  expect(screen.getAllByText(/^整備[A-C]$/).map(node => node.textContent)).toEqual(['整備B', '整備C', '整備A'])
  expect(request).toHaveBeenCalledWith('/api/owned-vehicles/3/maintenance', expect.objectContaining({
    body: JSON.stringify({ maintenanceDate: '2026-05-01', content: '整備C' })
  }))
})
