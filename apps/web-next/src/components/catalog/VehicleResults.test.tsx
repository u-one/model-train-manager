import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import type { OwnedVehicleApiOutput } from '@/lib/contracts/api'
import VehicleResults from './VehicleResults'

const push = vi.hoisted(() => vi.fn())
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }))

it.each(['grid', 'list'] as const)('%s で上限時にも選択解除と詳細表示ができる', viewMode => {
  const vehicles = [1, 201].map(id => ({
    id, purchasePriceIncludingTax: null, managementId: String(id), independentVehicle: { name: '車両' + id },
    currentStatus: 'NORMAL', storageCondition: 'WITH_CASE'
  })) as OwnedVehicleApiOutput[]
  const toggleSelected = vi.fn()
  const selectedIds = new Set(Array.from({ length: 200 }, (_, i) => i + 1))
  render(<VehicleResults {...{ vehicles, viewMode, selectedIds, toggleSelected }} selectMode />)
  const [selected, next] = screen.getAllByRole('checkbox')
  expect(next).toBeDisabled()
  fireEvent.click(selected)
  expect(toggleSelected).toHaveBeenCalledWith(1)
  fireEvent.click(screen.getByText('車両201'))
  expect(push).toHaveBeenCalledWith('/owned-vehicles/201')
})
