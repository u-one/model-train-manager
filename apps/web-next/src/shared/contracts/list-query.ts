import { z } from 'zod'

export const commaNumberList = z.string().optional().transform(value => {
  if (!value) return []
  return value.split(',').map(item => Number(item.trim()))
}).pipe(z.array(z.number().int().positive()).max(100))

export const commaTextList = z.string().optional().transform(value => {
  if (!value) return []
  return value.split(',').map(item => item.trim()).filter(Boolean)
}).pipe(z.array(z.string().min(1).max(30)).max(20))

export const paginationFields = {
  page: z.coerce.number().int().min(1).max(100000).default(1),
  limit: z.coerce.number().int().min(1).max(1000).default(100)
}
