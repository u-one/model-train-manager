import type { Prisma } from '@prisma/client'
import type { MaintenanceRecordInput } from '@/lib/contracts/maintenance-record'

export function insertRecord(tx: Prisma.TransactionClient, ownedVehicleId: number, input: MaintenanceRecordInput) {
  return tx.maintenanceRecord.create({
    data: {
      ownedVehicleId,
      maintenanceDate: new Date(`${input.maintenanceDate}T00:00:00.000Z`),
      content: input.content
    }
  })
}
