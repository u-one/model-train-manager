import { prisma } from '@/lib/prisma'
import { buildWhereClause, buildOrderBy } from './products-query'
import type { QueryParams } from '../contracts'

export async function listProducts(params: QueryParams, currentUserId?: number | null) {
  const { page, limit } = params
  const offset = (page - 1) * limit
  const where = buildWhereClause(params)
  const orderBy = buildOrderBy(params.sortBy, params.sortOrder)

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      include: {
        realVehicles: true,
        productTags: {
          include: {
            tag: true
          }
        },
        _count: currentUserId ? {
          select: {
            ownedVehicles: {
              where: { userId: currentUserId }
            }
          }
        } : undefined
      },
      orderBy,
      skip: offset,
      take: limit
    }),
    prisma.product.count({ where })
  ])

  return {
    products,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    }
  }
}
