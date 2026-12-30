import type { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'

// 候補は2件あれば曖昧と判定できる。取得項目は呼び出し側で指定する。
export function productMatchQuery(brand: string, productCode: string) {
  return {
    where: {
      brand: { equals: brand, mode: 'insensitive' },
      productCode: { equals: productCode, mode: 'insensitive' }
    },
    take: 2
  } as const
}

export function matchingProducts(brand: string, productCode: string) {
  return prisma.product.findMany({
    ...productMatchQuery(brand, productCode),
    include: { realVehicles: true }
  })
}

export function matchingProductIds(tx: Prisma.TransactionClient, brand: string, productCode?: string | null) {
  const query: Pick<Prisma.ProductFindManyArgs, 'where' | 'take'> = productCode == null
    ? { where: { brand: { equals: brand, mode: 'insensitive' }, productCode: null }, take: 2 }
    : productMatchQuery(brand, productCode)
  return tx.product.findMany({ ...query, select: { id: true } })
}
