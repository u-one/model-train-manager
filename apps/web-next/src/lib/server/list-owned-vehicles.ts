import 'server-only'
import { prisma } from '@/lib/prisma'
import {
  buildOrderBy, buildUserWhereClause, sortOwnedVehicleRows, isDisplaySort
} from '@/features/owned-vehicles/server'
import type { OwnedVehicleQuery } from '@/features/owned-vehicles/contracts'

const include = {
  product: { include: { realVehicles: true, productTags: { include: { tag: true } } } },
  independentVehicle: true,
  maintenanceRecords: { orderBy: { maintenanceDate: 'desc' as const }, take: 3 }
} as const

export async function listOwnedVehicles(userId: number, query: OwnedVehicleQuery) {
  const { page, limit, sortBy, sortOrder } = query
  const offset = (page - 1) * limit
  const where = buildUserWhereClause(userId, query)
  if (!isDisplaySort(sortBy)) {
    const [ownedVehicles, total] = await Promise.all([
      prisma.ownedVehicle.findMany({
        where, include, orderBy: buildOrderBy(sortBy, sortOrder), skip: offset, take: limit
      }),
      prisma.ownedVehicle.count({ where })
    ])
    return { ownedVehicles, total }
  }

  // 表示値は製品と独立車両を横断するため、整備履歴・タグ等はページ確定後に取得する。
  return prisma.$transaction(async tx => {
    const rows = await tx.ownedVehicle.findMany({
      where,
      select: {
        id: true,
        product: { select: { name: true, brand: true, productCode: true, type: true } },
        independentVehicle: { select: { name: true, brand: true, productCode: true, vehicleType: true } }
      }
    })
    const ids = sortOwnedVehicleRows(rows, sortBy, sortOrder)
      .slice(offset, offset + limit).map(row => row.id)
    if (!ids.length) return { ownedVehicles: [], total: rows.length }

    const details = await tx.ownedVehicle.findMany({ where: { userId, id: { in: ids } }, include })
    const byId = new Map(details.map(row => [row.id, row]))
    return { ownedVehicles: ids.map(id => byId.get(id)!), total: rows.length }
  }, { isolationLevel: 'RepeatableRead' })
}
