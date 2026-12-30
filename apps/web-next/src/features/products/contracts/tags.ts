import { z } from 'zod'

const id = z.number().int().positive()
const unique = (ids: number[]) => new Set(ids).size === ids.length

export const addTagSchema = z.object({ tagId: id }).strict()
export const replaceTagsSchema = z.object({ tagIds: z.array(id).max(100).refine(unique) }).strict()
export const bulkTagsSchema = z.object({
  productIds: z.array(id).min(1).max(1000).refine(unique),
  mode: z.enum(['add', 'replace', 'remove']),
  tagIds: z.array(id).min(1).max(100).refine(unique)
}).strict()

export type TagChange = z.infer<typeof bulkTagsSchema>
