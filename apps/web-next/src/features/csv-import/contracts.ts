import type { StorageCondition, VehicleStatus } from "@prisma/client"

export interface ParsedCSVResult<T> {
  data: T[]
  errors: string[]
  skippedRows: number[]
  warnings?: string[]
}

export interface ProductCSVRow {
  brand: string
  productCode: string | null
  parentCode: string | null  // 親品番（セット単品用）
  name: string
  type: string // '単品' | 'セット' | 'セット単品'
  releaseYear: number | null
  priceExcludingTax: number | null
  priceIncludingTax: number | null
  description: string | null
  imageUrl: string | null
  vehicleType: string | null
  company: string | null
  manufacturingYear: string | null
  operationLine: string | null
  notes: string | null
}

export interface OwnedVehicleCSVRow {
  managementId: string
  productBrand: string | null
  productCode: string | null
  productName: string | null
  independentName: string | null
  independentBrand: string | null
  independentVehicleType: string | null
  currentStatus: VehicleStatus
  storageCondition: StorageCondition
  purchaseDate: string | null
  purchasePriceIncludingTax: number | null
  notes: string | null
}

export type RowResult<T> = { value: T; warning?: string } | { error: string }
