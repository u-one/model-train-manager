import 'server-only'
import type { ProductInput } from '@/lib/contracts/product'
import { createProduct } from '@/features/products/server'
import { createLinkedProduct } from './links'

export function registerProduct({ linkOwnedVehicleId, ...input }: ProductInput, userId: number) {
  return linkOwnedVehicleId
    ? createLinkedProduct(input, linkOwnedVehicleId, userId)
    : createProduct(input, userId)
}
