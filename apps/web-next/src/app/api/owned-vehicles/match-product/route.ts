import { NextRequest, NextResponse } from 'next/server'
import { getAuthContext } from '@/lib/server/auth'
import { productMatchSchema } from '@/features/products/contracts'
import { apiErrorJson, apiErrorResponse } from '@/lib/server/api-errors'
import { findMatchingProduct } from '@/features/products/matching'

export async function POST(request: NextRequest) {
  try {
    const auth = await getAuthContext()
    if (!auth.session?.user?.email) {
      return apiErrorJson('ログインが必要です', 401, 'UNAUTHENTICATED')
    }
    if (!auth.user) {
      return apiErrorJson('ユーザーが見つかりません', 404, 'NOT_FOUND')
    }

    const parsed = productMatchSchema.safeParse(await request.json())
    if (!parsed.success) return apiErrorResponse(parsed.error, 'メーカーと品番を確認してください')
    const { brand, productCode } = parsed.data

    const product = await findMatchingProduct(brand, productCode)
    return NextResponse.json({ product })
  } catch (error) {
    return apiErrorResponse(error, '製品を照合できませんでした')
  }
}
