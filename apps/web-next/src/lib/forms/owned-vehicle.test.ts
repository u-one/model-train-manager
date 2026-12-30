import { expect, it } from 'vitest'
import { ownedVehicleFormToApiInput } from './owned-vehicle'
import { ownedVehicleInputSchema, ownedVehicleInputToData } from '../contracts/owned-vehicle'
import { defaultOwnedVehicleValues } from '../validations/owned-vehicle'

it('製品紐付け時の0円・日付・画像をAPIから保存値まで保持する', () => {
  const input = ownedVehicleInputSchema.parse(ownedVehicleFormToApiInput({
    ...defaultOwnedVehicleValues, productId: 7, purchaseDate: '2024-02-29',
    purchasePriceIncludingTax: 0, purchasePriceExcludingTax: NaN, notes: '  '
  }, [' ', '/a.png']))
  expect(ownedVehicleInputToData(input, 3)).toMatchObject({
    userId: 3, productId: 7, purchaseDate: new Date('2024-02-29T00:00:00Z'),
    purchasePriceIncludingTax: 0, purchasePriceExcludingTax: null, notes: null, imageUrls: ['/a.png']
  })
})

it('独立車両では製品の入力を送らず空欄をnullにする', () => {
  const input = ownedVehicleInputSchema.parse(ownedVehicleFormToApiInput({
    ...defaultOwnedVehicleValues, vehicleType: 'INDEPENDENT', productId: 4,
    independentVehicle: { name: ' 車両 ', brand: ' ' }
  }, []))
  expect(input.productId).toBeUndefined()
  expect(input.independentVehicle).toMatchObject({ name: '車両', brand: null })
  expect(input.purchaseDate).toBeNull()
})

it('製品未選択のNaNを送らず、メーカーと品番で照合できる入力にする', () => {
  const input = ownedVehicleFormToApiInput({
    ...defaultOwnedVehicleValues, productId: NaN, productBrand: ' KATO ', productCode: ' 123 '
  }, [])
  expect(input).toMatchObject({ productId: undefined, productBrand: 'KATO', productCode: '123' })
  expect(ownedVehicleInputSchema.safeParse(input).success).toBe(true)
})

it('独立車両の情報がなければ車両名を空文字にし、APIの必須検証で拒否する', () => {
  const input = ownedVehicleFormToApiInput({
    ...defaultOwnedVehicleValues, managementId: undefined, vehicleType: 'INDEPENDENT', independentVehicle: undefined
  }, [])
  expect(input).toMatchObject({ managementId: '', independentVehicle: { name: '' } })
  expect(ownedVehicleInputSchema.safeParse(input).success).toBe(false)
})
