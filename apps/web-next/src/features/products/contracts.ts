import { z } from 'zod'
import { commaNumberList, commaTextList, paginationFields } from '@/shared/contracts/list-query'

export const querySchema = z.object({
  brand: z.string().trim().max(100).optional(),
  type: z.enum(['SINGLE', 'SET', 'SET_SINGLE']).optional(),
  search: z.string().trim().max(200).optional(),
  excludeSetSingle: z.enum(['true', 'false']).optional().transform(value => value === 'true'),
  sortBy: z.enum(['createdAt', 'name', 'brandCode', 'category']).default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('asc'),
  ...paginationFields,
  tags: commaNumberList,
  tag_operator: z.enum(['AND', 'OR']).default('OR'),
  exclude_tags: commaNumberList,
  no_tags_categories: commaTextList
})

export type QueryParams = z.infer<typeof querySchema>

export function parseQueryParams(searchParams: URLSearchParams): QueryParams {
  return querySchema.parse(Object.fromEntries(searchParams))
}

export { componentInputSchema, type ComponentInput } from './contracts/components'
export { addTagSchema, replaceTagsSchema, bulkTagsSchema, type TagChange } from './contracts/tags'

export const productMatchSchema = z.object({
  brand: z.string().trim().min(1).max(100),
  productCode: z.string().trim().min(1).max(100)
}).strict()
