import 'server-only'
import type { OwnedVehicleCSVRow } from '../parser'
import { prisma } from '@/lib/prisma'
import { createOwnedVehicleInTransaction } from '@/features/owned-vehicles/server'
import { prepareRows, type ValidRow } from './vehicle-rows'
import { loadCandidates } from '../infrastructure/vehicle-candidates'

const BATCH_SIZE = 50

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
  const { existingManagementIds, products } = await loadCandidates(userId, managementIds)
  const { validRows, errors } = prepareRows(rows, existingManagementIds, products)
  const counts = await saveBatches(validRows, userId, errors)
  return { totalRows: rows.length, ...counts, errorCount: errors.length, errors }
}
