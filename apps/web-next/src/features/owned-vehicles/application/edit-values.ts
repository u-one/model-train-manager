import type { OwnedVehicleApiOutput } from '@/lib/contracts/api'
import { defaultOwnedVehicleValues, type OwnedVehicleFormData } from '@/lib/validations/owned-vehicle'

function editPurchaseValues(vehicle: OwnedVehicleApiOutput) {
  return {
    purchaseDate: vehicle.purchaseDate?.slice(0, 10) ?? '',
    purchasePriceExcludingTax: vehicle.purchasePriceExcludingTax ?? undefined,
    purchasePriceIncludingTax: vehicle.purchasePriceIncludingTax ?? undefined,
    purchaseStore: vehicle.purchaseStore ?? '',
    purchaseCondition: vehicle.purchaseCondition ?? undefined
  }
}

export function editVehicleValues(vehicle: OwnedVehicleApiOutput): OwnedVehicleFormData {
  return {
    ...defaultOwnedVehicleValues,
    ...editPurchaseValues(vehicle),
    managementId: vehicle.managementId,
    vehicleType: vehicle.product ? 'PRODUCT' : 'INDEPENDENT',
    productId: vehicle.productId ?? vehicle.product?.id ?? undefined,
    independentVehicle: editIndependentValues(vehicle.independentVehicle),
    currentStatus: vehicle.currentStatus,
    storageCondition: vehicle.storageCondition,
    notes: vehicle.notes ?? '',
    maintenanceNotes: vehicle.maintenanceNotes ?? ''
  }
}

function editIndependentValues(independent: OwnedVehicleApiOutput['independentVehicle']) {
  return independent ? {
    name: independent.name,
    brand: independent.brand ?? '',
    productCode: independent.productCode ?? '',
    vehicleType: independent.vehicleType ?? '',
    description: independent.description ?? ''
  } : defaultOwnedVehicleValues.independentVehicle
}
