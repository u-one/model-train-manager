import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthContext } from '@/lib/server/auth'
import { z } from 'zod'
import { apiErrorJson, apiErrorResponse } from '@/lib/server/api-errors'
import { requireProductMatch, productMatchQuery } from '@/lib/server/product-matching'

export async function POST(request: NextRequest) {
  try {
    const auth = await getAuthContext()
    if (!auth.session?.user?.email) {
      return apiErrorJson('ログインが必要です', 401, 'UNAUTHENTICATED')
    }
    if (!auth.user) {
      return apiErrorJson('ユーザーが見つかりません', 404, 'NOT_FOUND')
    }

    const parsed = z.object({ brand: z.string().trim().min(1).max(100), productCode: z.string().trim().min(1).max(100) }).strict().safeParse(await request.json())
    if (!parsed.success) return apiErrorResponse(parsed.error, 'メーカーと品番を確認してください')
    const { brand, productCode } = parsed.data

    const candidates = await prisma.product.findMany({
      ...productMatchQuery(brand, productCode),
      include: { realVehicles: true }
    })
    const product = requireProductMatch(candidates, {
      missing: 'マッチする製品が見つかりません',
      suggestion: '新しい製品として登録するか、メーカー・品番を確認してください',
      ambiguous: '一致する製品が複数あります'
    })
    return NextResponse.json({ product })
  } catch (error) {
    return apiErrorResponse(error, '製品を照合できませんでした')
  }
}
