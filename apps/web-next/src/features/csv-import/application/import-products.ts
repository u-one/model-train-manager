import 'server-only'
import type { ProductCSVRow } from '../parser'
import { productInputSchema } from '@/lib/contracts/product'
import { describeApiError } from '@/lib/server/api-errors'
import { createImportedProduct } from '@/features/products/server'
import { productMatchKey } from '@/features/products/matching'

function productInput(row: ProductCSVRow) {
  const type = row.type === 'セット' ? 'SET' : row.type === 'セット単品' ? 'SET_SINGLE' : 'SINGLE'
  const realVehicle = {
    vehicleType: row.vehicleType,
    company: row.company,
    manufacturingYear: row.manufacturingYear,
    operationLine: row.operationLine,
    notes: row.notes
  }
  return productInputSchema.safeParse({
    brand: row.brand,
    productCode: row.productCode,
    parentCode: row.parentCode,
    type,
    name: row.name,
    releaseYear: row.releaseYear,
    priceExcludingTax: row.priceExcludingTax,
    priceIncludingTax: row.priceIncludingTax,
    description: row.description,
    imageUrls: row.imageUrl ? [row.imageUrl] : [],
    realVehicles: Object.values(realVehicle).some(Boolean) ? [realVehicle] : []
  })
}

export async function importProducts(rows: ProductCSVRow[], userId: number, warnings: string[]) {
  const seen = new Set<string>()
  const errors: string[] = []
  for (const [index, row] of rows.entries()) {
    const prefix = `行 ${index + 3}: `
    const parsed = productInput(row)
    if (!parsed.success) {
      errors.push(prefix + parsed.error.issues.map(issue => issue.message).join('、'))
      continue
    }
    const key = productMatchKey(parsed.data.brand, parsed.data.productCode ?? '')
    if (seen.has(key)) {
      errors.push(prefix + '同じメーカー・品番がこのCSV内に重複しています')
      continue
    }
    seen.add(key)
    try {
      await createImportedProduct(parsed.data, userId)
    } catch (error) {
      const [message] = describeApiError(error, '製品登録エラー')
      errors.push(prefix + message)
    }
  }
  return {
    totalRows: rows.length, successCount: rows.length - errors.length,
    errorCount: errors.length, errors, warnings
  }
}
