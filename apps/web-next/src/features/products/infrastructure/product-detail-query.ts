import { Session } from 'next-auth'
import { Prisma } from '@prisma/client'

function ownedByViewer(session: Session | null): { where: Prisma.OwnedVehicleWhereInput } {
  const userId = Number(session?.user.id)
  return { where: Number.isSafeInteger(userId) && userId > 0 ? { userId } : { id: { in: [] } } }
}

export function relatedProductInclude(session: Session | null) {
  return {
    realVehicles: true,
    _count: { select: { ownedVehicles: ownedByViewer(session) } }
  } as const satisfies Prisma.ProductInclude
}

export function buildProductDetailInclude(session: Session | null) {
  return {
    realVehicles: true,
    ownedVehicles: ownedByViewer(session),
    createdByUser: { select: { id: true, name: true } },
    productTags: { include: { tag: true } }
  } as const satisfies Prisma.ProductInclude
}
