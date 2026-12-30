import 'server-only'
import { prisma } from '@/lib/prisma'
import type { MaintenanceRecordInput } from '@/lib/contracts/maintenance-record'
import { requireOwnedVehicle } from '@/features/owned-vehicles/server'
import { insertRecord } from '../infrastructure/records'

export function addMaintenanceRecord(id: number, userId: number, input: MaintenanceRecordInput) {
  return prisma.$transaction(async tx => {
    const vehicle = await requireOwnedVehicle(tx, id, userId)
    return insertRecord(tx, vehicle.id, input)
  })
}
