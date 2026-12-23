import 'server-only'
import type { OwnedVehicleCSVRow } from '@/lib/csv-parser'
import { prisma } from '@/lib/prisma'
import { ownedVehicleInputSchema, type OwnedVehicleInput } from '@/lib/contracts/owned-vehicle'
import { createOwnedVehicleInTransaction } from './owned-vehicles'
import { classifyProductMatch, productMatchKey } from './product-matching'

type Product = { id: number; brand: string; productCode: string | null }
type ValidRow = { rowNumber: number; input: OwnedVehicleInput }
const BATCH_SIZE = 50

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

function prepareRows(rows: OwnedVehicleCSVRow[], ids: Set<string>, products: Map<string, Product[]>) {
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

async function saveBatches(validRows: ValidRow[], userId: number, errors: string[]) {
  let successCount = 0
  let linkedCount = 0
  let independentCount = 0
  const batches: Array<{ batch: number; rowCount: number; committed: boolean; error?: string }> = []
  for (let start = 0; start < validRows.length; start += BATCH_SIZE) {
    const batch = validRows.slice(start, start + BATCH_SIZE)
    try {
      await prisma.$transaction(async tx => {
        for (const item of batch) {
          await createOwnedVehicleInTransaction(tx, item.input, userId)
        }
      }, { timeout: 50000 })
      successCount += batch.length
      independentCount += batch.filter(item => item.input.vehicleType === 'INDEPENDENT').length
      linkedCount += batch.filter(item => item.input.vehicleType === 'PRODUCT').length
      batches.push({ batch: batches.length + 1, rowCount: batch.length, committed: true })
    } catch (error) {
      const message = error instanceof Error ? error.message : '不明なエラー'
      errors.push(...batch.map(item => `行 ${item.rowNumber}: バッチ登録に失敗したため未登録です`))
      batches.push({ batch: batches.length + 1, rowCount: batch.length, committed: false, error: message })
    }
  }

  return { successCount, linkedCount, independentCount, batches }
}

export async function importOwnedVehicles(rows: OwnedVehicleCSVRow[], userId: number) {
  const managementIds = [...new Set(rows.map(row => row.managementId.trim()).filter(Boolean))]
  const [existingVehicles, products] = await Promise.all([
    prisma.ownedVehicle.findMany({
      where: { userId, managementId: { in: managementIds } },
      select: { managementId: true }
    }),
    prisma.product.findMany({ select: { id: true, brand: true, productCode: true } })
  ])
  const existingManagementIds = new Set(existingVehicles.map(vehicle => vehicle.managementId))
  const { validRows, errors } = prepareRows(rows, existingManagementIds, indexProducts(rows, products))
  const counts = await saveBatches(validRows, userId, errors)
  return { totalRows: rows.length, ...counts, errorCount: errors.length, errors }
}
