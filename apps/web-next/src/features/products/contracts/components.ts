import { z } from 'zod'
import { productInputSchema } from '@/lib/contracts/product'

export const componentInputSchema = z.object({
  componentData: productInputSchema.omit({
    type: true,
    parentCode: true,
    setProductIds: true,
    linkOwnedVehicleId: true
  })
}).strict()

export type ComponentInput = z.infer<typeof componentInputSchema>['componentData']
