import { expect, it } from 'vitest'
import type { OwnedVehicleApiOutput, ProductApiOutput } from '@/lib/contracts/api'
import { ownedVehicleInputSchema } from '@/lib/contracts/owned-vehicle'
import { ownedVehicleFormToApiInput } from '@/lib/forms/owned-vehicle'
import { ownedVehicleFormSchema } from '@/lib/validations/owned-vehicle'
import { editVehicleValues } from './edit-values'

const dates = { createdAt: '2024-01-01T00:00:00.000Z', updatedAt: '2024-01-02T00:00:00.000Z' }
const vehicle: OwnedVehicleApiOutput = {
  ...dates, id: 11, userId: 3, managementId: 'A-11', productId: null,
  currentStatus: 'NEEDS_REPAIR', storageCondition: 'WITHOUT_CASE',
  purchaseDate: null, purchasePriceExcludingTax: null, purchasePriceIncludingTax: null,
  purchaseStore: null, purchaseCondition: null, notes: null, maintenanceNotes: null, imageUrls: []
}
const product: ProductApiOutput = {
  ...dates, id: 17, name: '電車', brand: 'KATO', productCode: '10-001', type: 'SINGLE',
  parentCode: null, releaseYear: null, priceExcludingTax: null, priceIncludingTax: null,
  janCode: null, description: null, tags: [], vehicleCount: 1, url: null, icon: null,
  createdByUserId: null, imageUrls: []
}

it('CSV由来の独立車両を編集しても、フォーム検証と送信を通して品番を保持する', () => {
  const initial = editVehicleValues({
    ...vehicle,
    independentVehicle: {
      ...dates, id: 23, ownedVehicleId: vehicle.id, name: '電車', brand: 'KATO',
      productCode: '10-001', vehicleType: '通勤型', description: '未照合'
    }
  })
  const edited = ownedVehicleFormSchema.parse({ ...initial, notes: '確認済み' })
  const input = ownedVehicleInputSchema.parse(ownedVehicleFormToApiInput(edited, []))
  expect(input).toMatchObject({
    vehicleType: 'INDEPENDENT', notes: '確認済み',
    independentVehicle: {
      name: '電車', brand: 'KATO', productCode: '10-001', vehicleType: '通勤型', description: '未照合'
    }
  })
  expect(input.productId).toBeUndefined()
})

it('製品の紐付けと購入日・0円、状態、メモを編集初期値に引き継ぐ', () => {
  const initial = editVehicleValues({
    ...vehicle, product, productId: product.id,
    purchaseDate: '2024-02-29T00:00:00.000Z', purchasePriceExcludingTax: 0, purchasePriceIncludingTax: 0,
    purchaseStore: '模型店', purchaseCondition: 'USED', notes: 'メモ', maintenanceNotes: '要整備'
  })
  expect(initial).toMatchObject({
    managementId: 'A-11', vehicleType: 'PRODUCT', productId: 17,
    currentStatus: 'NEEDS_REPAIR', storageCondition: 'WITHOUT_CASE',
    purchaseDate: '2024-02-29', purchasePriceExcludingTax: 0, purchasePriceIncludingTax: 0,
    purchaseStore: '模型店', purchaseCondition: 'USED', notes: 'メモ', maintenanceNotes: '要整備'
  })
  expect(editVehicleValues({ ...vehicle, product }).productId).toBe(product.id)
})

it('独立車両の未登録項目を空欄にし、金額の未入力と0円を区別する', () => {
  const initial = editVehicleValues({
    ...vehicle,
    independentVehicle: {
      ...dates, id: 23, ownedVehicleId: vehicle.id, name: '電車', brand: null,
      productCode: null, vehicleType: null, description: null
    }
  })
  expect(initial).toMatchObject({
    vehicleType: 'INDEPENDENT', productId: undefined,
    independentVehicle: { name: '電車', brand: '', productCode: '', vehicleType: '', description: '' },
    purchaseDate: '', purchasePriceExcludingTax: undefined, purchasePriceIncludingTax: undefined,
    purchaseStore: '', purchaseCondition: undefined, notes: '', maintenanceNotes: ''
  })
})
