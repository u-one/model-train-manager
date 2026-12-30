import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import type { OwnedVehicle } from '@/types/domain'
import OwnedVehicleListItem from './OwnedVehicleListItem'

const vehicle: OwnedVehicle = {
  id: 1, managementId: 'V1', notes: null, imageUrls: [],
  currentStatus: 'NORMAL', storageCondition: 'WITH_CASE',
  purchaseDate: null, purchasePriceIncludingTax: null
}

it('製品車両では品番・種別・タグと0円の購入情報を表示する', () => {
  render(<OwnedVehicleListItem vehicle={{
    ...vehicle, purchasePriceIncludingTax: 0, purchaseDate: '2024-04-10',
    product: {
      id: 7, name: '中央線', brand: 'KATO', type: 'SET', productCode: '10-001',
      productTags: [{ tag: { id: 3, category: 'vehicle_type', name: '電車' } }]
    }
  }} />)
  for (const text of ['中央線', 'KATO', '10-001', 'セット', '電車', '¥0']) {
    expect(screen.getByText(text)).toBeVisible()
  }
  expect(screen.getByText(/^購入:/)).toBeVisible()
})

it('独立記録の名称と形式を表示し、情報がない行は既定値に戻す', () => {
  const view = render(<OwnedVehicleListItem vehicle={{
    ...vehicle, independentVehicle: { name: '試験車', brand: '自作', vehicleType: '試作型' }
  }} />)
  for (const text of ['試験車', '自作', '試作型']) expect(screen.getByText(text)).toBeVisible()
  view.rerender(<OwnedVehicleListItem vehicle={vehicle} />)
  expect(screen.queryByText('試作型')).toBeNull()
  expect(screen.getByText('名称未設定')).toBeVisible()
  expect(screen.getByText('不明')).toBeVisible()
})
