import type { Session } from 'next-auth'
import { relatedProductInclude } from './product-detail-query'
import { prisma } from '@/lib/prisma'
import { PRODUCT_TYPE_SET_SINGLE } from '@/constants/productTypes'

export function findSet(id: number) {
  return prisma.product.findUnique({
    where: { id },
    select: { brand: true, productCode: true, type: true }
  })
}

export function findComponents(productId: number, setProduct: { brand: string, productCode: string | null }, session: Session | null) {
  // ID関係を優先し、移行中は未解決の旧 parentCode 関係も表示する。
  return prisma.product.findMany({
    where: setProduct.productCode
      ? {
          type: PRODUCT_TYPE_SET_SINGLE,
          OR: [
            { parentSets: { some: { setProductId: productId } } },
            { brand: { equals: setProduct.brand, mode: 'insensitive' }, parentCode: { equals: setProduct.productCode, mode: 'insensitive' } }
          ]
        }
      : { type: PRODUCT_TYPE_SET_SINGLE, parentSets: { some: { setProductId: productId } } },
    include: relatedProductInclude(session),
    orderBy: { createdAt: 'asc' }
  })
}
