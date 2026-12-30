import type { Prisma } from '@prisma/client'
import type { OwnedVehicleQuery } from '../contracts'

export function buildOrderBy(sortBy: OwnedVehicleQuery['sortBy'], sortOrder: Prisma.SortOrder): Prisma.OwnedVehicleOrderByWithRelationInput[] {
  const id = { id: 'asc' as const }
  switch (sortBy) {
    case 'purchaseDate':
      return [{ purchaseDate: { sort: sortOrder, nulls: sortOrder === 'asc' ? 'first' : 'last' } }, id]
    case 'managementId': return [{ managementId: sortOrder }, id]
    case 'createdAt': return [{ createdAt: sortOrder }, id]
    case 'name': return [{ product: { name: sortOrder } }, { independentVehicle: { name: sortOrder } }, id]
    case 'productCode': return [{ product: { productCode: sortOrder } }, { independentVehicle: { productCode: sortOrder } }, id]
    case 'category': return [{ product: { type: sortOrder } }, { independentVehicle: { name: sortOrder } }, id]
  }
}
