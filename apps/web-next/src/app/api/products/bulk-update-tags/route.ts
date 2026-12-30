import { NextRequest, NextResponse } from 'next/server'
import { updateProductTags } from '@/features/products/server'
import { getAuthContext } from '@/lib/server/auth'
import { bulkTagsSchema } from '@/features/products/contracts'
import { apiErrorJson, apiErrorResponse } from '@/lib/server/api-errors'

// 製品一括タグ更新API
export async function POST(request: NextRequest) {
  try {
    const auth = await getAuthContext()
    if (!auth.session?.user?.email) {
      return apiErrorJson('ログインが必要です', 401, 'UNAUTHENTICATED')
    }

    const parsed = bulkTagsSchema.safeParse(await request.json())
    if (!parsed.success) return apiErrorResponse(parsed.error, '一括タグ更新の入力値を確認してください')
    const updatedCount = await updateProductTags(parsed.data)
    return NextResponse.json({ success: true, updatedCount, totalRequested: parsed.data.productIds.length })
  } catch (error) {
    return apiErrorResponse(error, '製品タグを一括更新できませんでした')
  }
}
