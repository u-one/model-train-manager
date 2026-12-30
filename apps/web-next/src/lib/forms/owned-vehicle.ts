import type { OwnedVehicleFormData } from '@/lib/validations/owned-vehicle'
import { optionalText, optionalInteger } from './values'

export function ownedVehicleFormToApiInput(data: OwnedVehicleFormData, imageUrls: string[]) {
  return {
    managementId: data.managementId?.trim() ?? '',
    vehicleType: data.vehicleType,
    ...vehicleIdentity(data),
    currentStatus: data.currentStatus,
    storageCondition: data.storageCondition,
    purchaseDate: data.purchaseDate || null,
    purchasePriceExcludingTax: optionalInteger(data.purchasePriceExcludingTax),
    purchasePriceIncludingTax: optionalInteger(data.purchasePriceIncludingTax),
    purchaseStore: optionalText(data.purchaseStore),
    purchaseCondition: data.purchaseCondition || null,
    notes: optionalText(data.notes),
    maintenanceNotes: optionalText(data.maintenanceNotes),
    imageUrls: imageUrls.filter(url => url.trim() !== '')
  }
}

function vehicleIdentity(data: OwnedVehicleFormData) {
  if (data.vehicleType === 'PRODUCT') {
    return {
      productId: Number.isInteger(data.productId) ? data.productId : undefined,
      productBrand: data.productBrand?.trim() || undefined,
      productCode: data.productCode?.trim() || undefined
    }
  }
  return independentIdentity(data.independentVehicle)
}

function independentIdentity(vehicle: OwnedVehicleFormData['independentVehicle']) {
  return { independentVehicle: {
    name: vehicle?.name?.trim() ?? '',
    brand: optionalText(vehicle?.brand),
    productCode: optionalText(vehicle?.productCode),
    vehicleType: optionalText(vehicle?.vehicleType),
    description: optionalText(vehicle?.description)
  } }
}
