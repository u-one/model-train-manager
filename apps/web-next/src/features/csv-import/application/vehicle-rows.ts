import type { OwnedVehicleCSVRow } from '../parser'
import { ownedVehicleInputSchema, type OwnedVehicleInput } from '@/lib/contracts/owned-vehicle'
import { classifyProductMatch, productMatchKey } from '@/features/products/matching'

type Product = { id: number; brand: string; productCode: string | null }
export type ValidRow = { rowNumber: number; input: OwnedVehicleInput }

function indexProducts(rows: OwnedVehicleCSVRow[], products: Product[]) {
  const productMatches = new Map<string, typeof products>()
  for (const row of rows) {
    if (row.productBrand && row.productCode) {
      productMatches.set(productMatchKey(row.productBrand, row.productCode), [])
    }
  }
  // CSVに登場する組み合わせだけを保持し、曖昧と分かる2件で打ち切る。
  for (const product of products) {
    if (!product.productCode) continue
    const matches = productMatches.get(productMatchKey(product.brand, product.productCode))
    if (matches && matches.length < 2) matches.push(product)
  }
  return productMatches
}

function resolveVehicle(row: OwnedVehicleCSVRow, products: Map<string, Product[]>) {
  const { productBrand, productCode, independentVehicleType: vehicleType } = row
  if (!productBrand || !productCode) {
    return { independentVehicle: {
      name: row.independentName || '(商品名不明)', brand: row.independentBrand, vehicleType,
      description: 'CSV取込時に製品情報がなかったため独立車両として登録'
    } }
  }
  const match = classifyProductMatch(products.get(productMatchKey(productBrand, productCode)) ?? [])
  if (match.status === 'ambiguous') return null
  if (match.status === 'matched') return { productId: match.product.id }
  return { independentVehicle: {
    name: row.productName || `${productBrand} ${productCode}`, brand: productBrand, productCode, vehicleType,
    description: 'CSV取込時に一致する製品がなかったため独立車両として登録'
  } }
}

export function prepareRows(rows: OwnedVehicleCSVRow[], ids: Set<string>, candidates: Product[]) {
  const products = indexProducts(rows, candidates)
  const validRows: ValidRow[] = []
  const errors: string[] = []
  for (const [index, row] of rows.entries()) {
    const rowNumber = index + 2
    const managementId = row.managementId.trim()
    if (managementId && ids.has(managementId)) {
      errors.push(`行 ${rowNumber}: 管理ID「${managementId}」が既存データまたはCSV内で重複しています`)
      continue
    }
    if (managementId) ids.add(managementId)
    const vehicle = resolveVehicle(row, products)
    if (!vehicle) {
      errors.push(`行 ${rowNumber}: メーカー・品番に一致する製品が複数あるため、保有車両へ自動紐付けできません`)
      continue
    }
    const validated = ownedVehicleInputSchema.safeParse({
      managementId, ...vehicle, vehicleType: vehicle.productId ? 'PRODUCT' : 'INDEPENDENT',
      currentStatus: row.currentStatus, storageCondition: row.storageCondition,
      purchaseDate: row.purchaseDate, purchasePriceIncludingTax: row.purchasePriceIncludingTax,
      notes: row.notes, imageUrls: []
    })
    if (validated.success) validRows.push({ rowNumber, input: validated.data })
    else errors.push(`行 ${rowNumber}: ${validated.error.issues.map(issue => issue.message).join('、')}`)
  }
  return { validRows, errors }
}
