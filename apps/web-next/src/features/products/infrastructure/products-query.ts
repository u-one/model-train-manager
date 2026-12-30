import type { Prisma } from '@prisma/client'
import { PRODUCT_TYPE_SET_SINGLE } from '@/constants/productTypes'
import type { QueryParams } from '../contracts'

export function buildWhereClause(params: QueryParams): Prisma.ProductWhereInput {
  const conditions: Prisma.ProductWhereInput[] = []
  if (params.brand) conditions.push({ brand: { equals: params.brand, mode: 'insensitive' } })

  if (params.type) conditions.push({ type: params.type })
  else if (params.excludeSetSingle) conditions.push({ type: { not: PRODUCT_TYPE_SET_SINGLE } })

  if (params.search) {
    conditions.push({ OR: [
      { name: { contains: params.search, mode: 'insensitive' } },
      { productCode: { contains: params.search, mode: 'insensitive' } },
      { description: { contains: params.search, mode: 'insensitive' } }
    ] })
  }

  if (params.tags.length > 0) {
    if (params.tag_operator === 'AND') {
      conditions.push(...params.tags.map(tagId => ({ productTags: { some: { tagId } } })))
    } else {
      conditions.push({ productTags: { some: { tagId: { in: params.tags } } } })
    }
  }

  if (params.exclude_tags.length > 0) {
    conditions.push({ NOT: { productTags: { some: { tagId: { in: params.exclude_tags } } } } })
  }

  for (const category of params.no_tags_categories) {
    conditions.push({ NOT: { productTags: { some: { tag: { category } } } } })
  }

  return conditions.length ? { AND: conditions } : {}
}

export function buildOrderBy(sortBy: QueryParams['sortBy'], sortOrder: Prisma.SortOrder): Prisma.ProductOrderByWithRelationInput[] {
  const tieBreaker = { id: 'asc' as const }
  switch (sortBy) {
    case 'createdAt': return [{ createdAt: sortOrder }, tieBreaker]
    case 'name': return [{ name: sortOrder }, tieBreaker]
    case 'brandCode': return [{ brand: sortOrder }, { productCode: sortOrder }, tieBreaker]
    case 'category': return [{ type: sortOrder }, { brand: sortOrder }, { productCode: sortOrder }, tieBreaker]
  }
}
