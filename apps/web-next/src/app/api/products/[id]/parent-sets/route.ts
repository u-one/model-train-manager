import { getAuthSession } from '@/lib/server/auth'
import { relatedProductInclude } from '@/lib/product-detail-query'
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import type { Product } from '@prisma/client'
import { PRODUCT_TYPE_SET, PRODUCT_TYPE_SET_SINGLE, PRODUCT_TYPE_SINGLE } from '@/constants/productTypes'
import { apiErrorJson, apiErrorResponse } from '@/lib/server/api-errors'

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

// 製品が所属するセット一覧取得
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const resolvedParams = await params
    const productId = Number(resolvedParams.id)
    if (!Number.isSafeInteger(productId) || productId < 1) return apiErrorJson('製品IDが不正です', 400, 'VALIDATION_ERROR')

    // 指定された製品情報を取得
    const product = await prisma.product.findUnique({
      where: { id: productId },
      select: { brand: true, productCode: true, type: true, parentCode: true }
    })

    if (!product) {
      return apiErrorJson('製品が見つかりません', 404, 'NOT_FOUND')
    }

    const lookup = await parentLookup(productId, product)
    if (!lookup) return NextResponse.json({ parentSets: [] })

    const include = relatedProductInclude(await getAuthSession())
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

    const parentSets = [...parentsById.values()]

    return NextResponse.json({ parentSets })
  } catch (error) {
    return apiErrorResponse(error, '所属セットを取得できませんでした')
  }
}
