import { relatedProductInclude } from './product-detail-query'
import type { Session } from 'next-auth'
import { prisma } from '@/lib/prisma'
import type { Product } from '@prisma/client'
import { PRODUCT_TYPE_SET, PRODUCT_TYPE_SET_SINGLE, PRODUCT_TYPE_SINGLE } from '@/constants/productTypes'

type Source = Pick<Product, 'type' | 'brand' | 'productCode' | 'parentCode'>

async function parentLookup(id: number, product: Source) {
  if (product.type === PRODUCT_TYPE_SET_SINGLE) {
    return { where: { componentProductId: id }, codes: product.parentCode ? [product.parentCode] : [] }
  }
  if (product.type !== PRODUCT_TYPE_SINGLE || !product.productCode) return null

  const component = {
    type: PRODUCT_TYPE_SET_SINGLE,
    brand: { equals: product.brand, mode: 'insensitive' },
    productCode: product.productCode
  } as const
  const legacy = await prisma.product.findMany({
    where: { ...component, parentCode: { not: null } },
    select: { parentCode: true }
  })
  const codes = legacy.map(row => row.parentCode).filter((code): code is string => Boolean(code))
  return { where: { componentProduct: { is: component } }, codes: [...new Set(codes)] }
}

export async function listParentSets(productId: number, session: Session | null) {
  const product = await prisma.product.findUnique({
    where: { id: productId },
    select: { brand: true, productCode: true, type: true, parentCode: true }
  })

  if (!product) return null

  const lookup = await parentLookup(productId, product)
  if (!lookup) return []

  const include = relatedProductInclude(session)
  const memberships = await prisma.productSetComponent.findMany({
    where: lookup.where,
    include: { setProduct: { include } }
  })
  const parentsById = new Map(memberships.map(({ setProduct }) => [setProduct.id, setProduct]))

  // ID関係へ移行できていない旧データも品番で補完する。
  if (lookup.codes.length > 0) {
    const legacySets = await prisma.product.findMany({
      where: {
        type: PRODUCT_TYPE_SET,
        brand: { equals: product.brand, mode: 'insensitive' },
        productCode: { in: lookup.codes }
      },
      include
    })
    for (const parentSet of legacySets) parentsById.set(parentSet.id, parentSet)
  }

  return [...parentsById.values()]
}
