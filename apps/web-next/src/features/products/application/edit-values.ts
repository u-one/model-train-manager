import type { ProductApiOutput } from '@/lib/contracts/api'
import type { ProductFormData } from '@/lib/validations/product'

export function editProductValues(data: ProductApiOutput): ProductFormData {
  return {
    brand: data.brand,
    productCode: data.productCode ?? '',
    parentCode: data.parentCode ?? '',
    name: data.name,
    type: data.type,
    releaseYear: data.releaseYear ?? undefined,
    priceExcludingTax: data.priceExcludingTax ?? undefined,
    priceIncludingTax: data.priceIncludingTax ?? undefined,
    description: data.description ?? '',
    imageUrls: data.imageUrls ?? [],
    realVehicles: (data.realVehicles ?? []).map(vehicle => ({
      vehicleType: vehicle.vehicleType ?? '',
      company: vehicle.company ?? '',
      manufacturingYear: vehicle.manufacturingYear ?? '',
      operationLine: vehicle.operationLine ?? '',
      notes: vehicle.notes ?? ''
    }))
  }
}
