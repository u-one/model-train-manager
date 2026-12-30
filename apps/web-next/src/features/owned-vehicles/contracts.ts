import { MAX_CONVERSION_COUNT } from '@/constants/conversion'
import { z } from 'zod'
import { sortKeys } from './domain/display-order'
import { commaNumberList, commaTextList, paginationFields } from '@/shared/contracts/list-query'

export const ownedVehicleQuerySchema = z.object({
  status: z.enum(['NORMAL', 'NEEDS_REPAIR', 'BROKEN']).optional(),
  condition: z.enum(['WITH_CASE', 'WITHOUT_CASE']).optional(),
  isIndependent: z.enum(['true', 'false']).optional(),
  brand: z.string().trim().max(100).optional(),
  type: z.enum(['SINGLE', 'SET', 'SET_SINGLE']).optional(),
  tags: commaNumberList,
  tag_operator: z.enum(['AND', 'OR']).default('OR'),
  exclude_tags: commaNumberList,
  no_tags_categories: commaTextList,
  search: z.string().trim().max(200).optional(),
  sortBy: z.enum(sortKeys).default('purchaseDate'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
  ...paginationFields
})

export type OwnedVehicleQuery = z.infer<typeof ownedVehicleQuerySchema>

export function parseOwnedVehicleQuery(searchParams: URLSearchParams): OwnedVehicleQuery {
  return ownedVehicleQuerySchema.parse(Object.fromEntries(searchParams))
}

export interface IndependentConversionSkip {
  ownedVehicleId: number
  reason: string
}

export interface IndependentConversionResult {
  createdProductCount: number
  linkedExistingProductCount: number
  convertedVehicleCount: number
  skipped: IndependentConversionSkip[]
}

export const patchSchema = z.union([
  z.object({ productId: z.number().int().positive() }).strict(),
  z.object({ imageUrls: z.array(z.string().trim().min(1).max(2048)).max(100) }).strict()
])

export const conversionSchema = z.object({
  ownedVehicleIds: z.array(z.number().int().positive()).min(1).max(MAX_CONVERSION_COUNT)
    .refine(ids => new Set(ids).size === ids.length)
}).strict()
