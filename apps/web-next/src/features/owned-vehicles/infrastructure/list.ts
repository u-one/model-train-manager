import type { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import type { OwnedVehicleQuery } from '../contracts'
import { buildAdminWhereClause } from './admin-filter'
import { buildOrderBy } from './order-by'

const include = {
  product: { include: { realVehicles: true, productTags: { include: { tag: true } } } },
  independentVehicle: true,
  maintenanceRecords: { orderBy: { maintenanceDate: 'desc' }, take: 3 }
} as const

export async function findAdminPage({ page, limit, search }: OwnedVehicleQuery) {
  const where = buildAdminWhereClause(search)
  const [ownedVehicles, total] = await Promise.all([
    prisma.ownedVehicle.findMany({
      where,
      include: {
        user: { select: { name: true, email: true } },
        product: { select: { brand: true, productCode: true, name: true, type: true } }
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit
    }),
    prisma.ownedVehicle.count({ where })
  ])
  return { ownedVehicles, total }
}

export async function findUserPage(
  where: Prisma.OwnedVehicleWhereInput, { sortBy, sortOrder, limit }: OwnedVehicleQuery, offset: number
) {
  const [ownedVehicles, total] = await Promise.all([
    prisma.ownedVehicle.findMany({
      where, include, orderBy: buildOrderBy(sortBy, sortOrder), skip: offset, take: limit
    }),
    prisma.ownedVehicle.count({ where })
  ])
  return { ownedVehicles, total }
}

export function findDisplayRows(tx: Prisma.TransactionClient, where: Prisma.OwnedVehicleWhereInput) {
  return tx.ownedVehicle.findMany({
    where,
    select: {
      id: true,
      product: { select: { name: true, brand: true, productCode: true, type: true } },
      independentVehicle: { select: { name: true, brand: true, productCode: true, vehicleType: true } }
    }
  })
}

export function findPageByIds(tx: Prisma.TransactionClient, userId: number, ids: number[]) {
  return tx.ownedVehicle.findMany({ where: { userId, id: { in: ids } }, include })
}
