import 'server-only'
import { prisma } from '@/lib/prisma'
import type { getAuthContext } from '@/lib/server/auth'
import { isAdminUser } from '@/lib/admin-auth'
import { ApiError } from '@/lib/server/api-errors'
import type { OwnedVehicleQuery } from '../contracts'
import { isDisplaySort, sortOwnedVehicleRows } from '../domain/display-order'
import { buildUserWhereClause } from '../infrastructure/filters'
import {
  findAdminPage, findDisplayRows, findPageByIds, findUserPage
} from '../infrastructure/list'

export async function listOwnedVehicles(userId: number, query: OwnedVehicleQuery) {
  const { page, limit, sortBy, sortOrder } = query
  const offset = (page - 1) * limit
  const where = buildUserWhereClause(userId, query)
  if (!isDisplaySort(sortBy)) return findUserPage(where, query, offset)

  // 表示値は製品と独立車両を横断するため、整備履歴・タグ等はページ確定後に取得する。
  return prisma.$transaction(async tx => {
    const rows = await findDisplayRows(tx, where)
    const ids = sortOwnedVehicleRows(rows, sortBy, sortOrder)
      .slice(offset, offset + limit).map(row => row.id)
    if (!ids.length) return { ownedVehicles: [], total: rows.length }

    const details = await findPageByIds(tx, userId, ids)
    const byId = new Map(details.map(row => [row.id, row]))
    return { ownedVehicles: ids.map(id => byId.get(id)!), total: rows.length }
  }, { isolationLevel: 'RepeatableRead' })
}

export async function getVehiclePage(
  auth: Awaited<ReturnType<typeof getAuthContext>>,
  query: OwnedVehicleQuery,
  includeUserAndProduct: boolean
) {
  const { page, limit } = query
  function format<T>({ ownedVehicles, total }: { ownedVehicles: T[]; total: number }) {
    return { ownedVehicles, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } }
  }
  if (includeUserAndProduct && await isAdminUser(auth)) {
    return format(await findAdminPage(query))
  }
  if (!auth.user) throw new ApiError('ユーザーが見つかりません', 404, 'NOT_FOUND')
  return format(await listOwnedVehicles(auth.user.id, query))
}
