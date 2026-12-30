import type { ProductFormData } from '@/lib/validations/product'
import { optionalText, optionalInteger } from './values'

export function productFormToApiInput(
  data: ProductFormData,
  options: { imageUrls: string[]; tagIds: number[]; linkOwnedVehicleId?: number; setProductIds?: number[] }
) {
  const realVehicles = (data.realVehicles ?? [])
    .filter(vehicle => Object.values(vehicle).some(value => Boolean(value?.trim())))
    .map(vehicle => ({
      vehicleType: optionalText(vehicle.vehicleType),
      company: optionalText(vehicle.company),
      manufacturingYear: optionalText(vehicle.manufacturingYear),
      operationLine: optionalText(vehicle.operationLine),
      notes: optionalText(vehicle.notes)
    }))

  return {
    brand: data.brand.trim(),
    productCode: optionalText(data.productCode),
    parentCode: optionalText(data.parentCode),
    name: data.name.trim(),
    type: data.type,
    releaseYear: optionalInteger(data.releaseYear),
    priceExcludingTax: optionalInteger(data.priceExcludingTax),
    priceIncludingTax: optionalInteger(data.priceIncludingTax),
    description: optionalText(data.description),
    imageUrls: [...options.imageUrls],
    realVehicles,
    tagIds: [...new Set(options.tagIds)],
    ...(options.linkOwnedVehicleId ? { linkOwnedVehicleId: options.linkOwnedVehicleId } : {}),
    ...(options.setProductIds ? { setProductIds: [...new Set(options.setProductIds)] } : {})
  }
}
