import { expect, it } from 'vitest'
import type { ProductApiOutput } from '@/lib/contracts/api'
import { editProductValues } from './edit-values'

const dates = { createdAt: '2024-01-01T00:00:00.000Z', updatedAt: '2024-01-02T00:00:00.000Z' }
const product: ProductApiOutput = {
  ...dates, id: 42, brand: 'KATO', name: '列車', type: 'SINGLE', productCode: null, parentCode: null,
  releaseYear: null, priceExcludingTax: null, priceIncludingTax: null, janCode: null,
  description: null, tags: [], vehicleCount: 1, url: null, icon: null, createdByUserId: null, imageUrls: []
}

it('未入力の数値と文字列、画像・実車情報を省略した応答を空欄にする', () => {
  const response = { ...product }
  Reflect.deleteProperty(response, 'imageUrls')
  expect(editProductValues(response)).toStrictEqual({
    brand: 'KATO', name: '列車', type: 'SINGLE', productCode: '', parentCode: '', description: '',
    releaseYear: undefined, priceExcludingTax: undefined, priceIncludingTax: undefined,
    imageUrls: [], realVehicles: []
  })
})

it('親品番・0円・画像を維持し、実車ごとに未入力の項目だけを空欄にする', () => {
  const real = { vehicleType: '電車', company: '鉄道', manufacturingYear: '2020', operationLine: '本線', notes: '試験' }
  const initial = editProductValues({
    ...product, type: 'SET_SINGLE', productCode: 'A', parentCode: 'P', description: '構成車',
    releaseYear: 2024, priceExcludingTax: 0, priceIncludingTax: 0, imageUrls: ['/a.png'],
    realVehicles: [
      { ...dates, id: 1, productId: 42, ...real },
      { ...dates, id: 2, productId: 42, vehicleType: null, company: null, manufacturingYear: null, operationLine: null, notes: null }
    ]
  })
  expect(initial).toStrictEqual({
    brand: 'KATO', name: '列車', type: 'SET_SINGLE', productCode: 'A', parentCode: 'P', description: '構成車',
    releaseYear: 2024, priceExcludingTax: 0, priceIncludingTax: 0, imageUrls: ['/a.png'],
    realVehicles: [real, { vehicleType: '', company: '', manufacturingYear: '', operationLine: '', notes: '' }]
  })
})
