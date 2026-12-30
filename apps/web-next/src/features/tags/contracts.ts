import { z } from 'zod'
import { tagInputSchema, tagUpdateSchema } from '@/lib/contracts/tag'

export { tagInputSchema, tagUpdateSchema }

export const tagListQuerySchema = z.object({
  includeProductCount: z.string().optional().transform(value => value === 'true'),
  category: z.string().trim().min(1).max(50).optional(),
  limit: z.coerce.number().int().min(1).max(1000).default(100),
  offset: z.coerce.number().int().min(0).max(1000000).default(0)
})

export type TagListQuery = z.infer<typeof tagListQuerySchema>
export type TagInput = z.infer<typeof tagInputSchema>
export type TagUpdate = z.infer<typeof tagUpdateSchema>
