import type { Session } from 'next-auth'
import { prisma } from '@/lib/prisma'
import { buildProductDetailInclude } from './product-detail-query'

export function findProductDetail(id: number, session: Session | null) {
  return prisma.product.findUnique({ where: { id }, include: buildProductDetailInclude(session) })
}

export function removeProduct(id: number) {
  return prisma.product.deleteMany({ where: { id } })
}
