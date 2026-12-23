import 'server-only'
import { prisma } from '@/lib/prisma'
import type { MaintenanceRecordInput } from '@/lib/contracts/maintenance-record'
import { ApiError } from './api-errors'

export function addMaintenanceRecord(id: number, userId: number, input: MaintenanceRecordInput) {
  return prisma.$transaction(async tx => {
    const vehicle = await tx.ownedVehicle.findFirst({ where: { id, userId }, select: { id: true } })
    if (!vehicle) throw new ApiError('保有車両が見つかりません', 404, 'NOT_FOUND')
    return tx.maintenanceRecord.create({
      data: {
        ownedVehicleId: vehicle.id,
        maintenanceDate: new Date(`${input.maintenanceDate}T00:00:00.000Z`),
        content: input.content
      }
    })
  })
}
