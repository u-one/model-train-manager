import type { Prisma } from '@prisma/client'
import type { OwnedVehicleQuery } from '../contracts'

type Filter = Prisma.OwnedVehicleWhereInput

function hasTag(tagId: number | { in: number[] }): Filter {
  return { product: { is: { productTags: { some: { tagId } } } } }
}

function tagFilters(params: OwnedVehicleQuery): Filter[] {
  const conditions: Filter[] = []
  if (params.tags.length > 0) {
    if (params.tag_operator === 'AND') {
      conditions.push(...params.tags.map(hasTag))
    } else {
      conditions.push(hasTag({ in: params.tags }))
    }
  }
  if (params.exclude_tags.length > 0) {
    conditions.push({ NOT: hasTag({ in: params.exclude_tags }) })
  }
  for (const category of params.no_tags_categories) {
    conditions.push({ OR: [
      { productId: null },
      { product: { is: { productTags: { none: { tag: { category } } } } } }
    ] })
  }
  return conditions
}

export function buildUserWhereClause(userId: number, params: OwnedVehicleQuery): Filter {
  const conditions: Filter[] = []
  if (params.status) conditions.push({ currentStatus: params.status })
  if (params.condition) conditions.push({ storageCondition: params.condition })
  if (params.isIndependent === 'true') conditions.push({ productId: null })
  if (params.isIndependent === 'false') conditions.push({ productId: { not: null } })

  if (params.brand) {
    const brandFilter = { contains: params.brand, mode: 'insensitive' as const }
    conditions.push({ OR: [
      { product: { is: { brand: brandFilter } } },
      { independentVehicle: { is: { brand: brandFilter } } }
    ] })
  }
  if (params.type) conditions.push({ product: { is: { type: params.type } } })

  conditions.push(...tagFilters(params))
  if (params.search) {
    const contains = { contains: params.search, mode: 'insensitive' as const }
    conditions.push({ OR: [
      { managementId: contains },
      { notes: contains },
      { product: { is: { name: contains } } },
      { product: { is: { productCode: contains } } },
      { independentVehicle: { is: { name: contains } } },
      { independentVehicle: { is: { brand: contains } } }
    ] })
  }

  return { userId, ...(conditions.length ? { AND: conditions } : {}) }
}
