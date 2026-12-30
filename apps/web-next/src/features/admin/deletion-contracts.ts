import { z } from 'zod'

const ids = z.array(z.number().int().positive()).min(1).max(1000)
  .refine(values => new Set(values).size === values.length)

export const productIdsSchema = z.object({ productIds: ids }).strict()
export const ownedVehicleIdsSchema = z.object({ ownedVehicleIds: ids }).strict()
