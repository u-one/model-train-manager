import { z } from 'zod'
import { sortKeys } from './domain/display-order'

const commaNumberList = z.string().optional().transform(value => {
  if (!value) return []
  return value.split(',').map(item => Number(item.trim()))
}).pipe(z.array(z.number().int().positive()).max(100))

const categoryList = z.string().optional().transform(value => {
  if (!value) return []
  return value.split(',').map(item => item.trim()).filter(Boolean)
}).pipe(z.array(z.string().min(1).max(30)).max(20))

export const ownedVehicleQuerySchema = z.object({
  status: z.enum(['NORMAL', 'NEEDS_REPAIR', 'BROKEN']).optional(),
  condition: z.enum(['WITH_CASE', 'WITHOUT_CASE']).optional(),
  isIndependent: z.enum(['true', 'false']).optional(),
  brand: z.string().trim().max(100).optional(),
  type: z.enum(['SINGLE', 'SET', 'SET_SINGLE']).optional(),
  tags: commaNumberList,
  tag_operator: z.enum(['AND', 'OR']).default('OR'),
  exclude_tags: commaNumberList,
  no_tags_categories: categoryList,
  search: z.string().trim().max(200).optional(),
  sortBy: z.enum(sortKeys).default('purchaseDate'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
  page: z.coerce.number().int().min(1).max(100000).default(1),
  limit: z.coerce.number().int().min(1).max(1000).default(100)
})

export type OwnedVehicleQuery = z.infer<typeof ownedVehicleQuerySchema>

export function parseOwnedVehicleQuery(searchParams: URLSearchParams): OwnedVehicleQuery {
  return ownedVehicleQuerySchema.parse(Object.fromEntries(searchParams))
}
