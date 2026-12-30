import { getAuthSession } from '@/lib/server/auth'
import { listParentSets } from '@/features/products/server'
import { NextRequest, NextResponse } from 'next/server'
import { apiErrorJson, apiErrorResponse } from '@/lib/server/api-errors'

// 製品が所属するセット一覧取得
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const resolvedParams = await params
    const productId = Number(resolvedParams.id)
    if (!Number.isSafeInteger(productId) || productId < 1) return apiErrorJson('製品IDが不正です', 400, 'VALIDATION_ERROR')

    const parentSets = await listParentSets(productId, await getAuthSession())
    if (!parentSets) return apiErrorJson('製品が見つかりません', 404, 'NOT_FOUND')
    return NextResponse.json({ parentSets })
  } catch (error) {
    return apiErrorResponse(error, '所属セットを取得できませんでした')
  }
}
