import type { Prisma } from '@prisma/client'

export function buildAdminWhereClause(search?: string): Prisma.OwnedVehicleWhereInput {
  if (!search) return {}
  const contains = { contains: search, mode: 'insensitive' as const }
  return { OR: [
    { managementId: contains },
    { product: { is: { name: contains } } },
    { product: { is: { brand: contains } } },
    { product: { is: { productCode: contains } } },
    { user: { name: contains } },
    { user: { email: contains } },
    { notes: contains }
  ] }
}
