import { NextRequest, NextResponse } from 'next/server'
import { removeProductTag } from '@/features/products/server'
import { getAuthContext } from '@/lib/server/auth'
import { apiErrorJson, apiErrorResponse } from '@/lib/server/api-errors'

type RouteParams = {
  params: Promise<{
    id: string
    tagId: string
  }>
}

// 製品からタグを削除
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const auth = await getAuthContext()
    if (!auth.session?.user?.email) {
      return apiErrorJson('ログインが必要です', 401, 'UNAUTHENTICATED')
    }

    const { id: idStr, tagId: tagIdStr } = await params
    const productId = Number(idStr)
    const tagId = Number(tagIdStr)
    if (!Number.isSafeInteger(productId) || productId < 1 || !Number.isSafeInteger(tagId) || tagId < 1) {
      return apiErrorJson('製品IDまたはタグIDが不正です', 400, 'VALIDATION_ERROR')
    }

    await removeProductTag(productId, tagId)
    return NextResponse.json({ message: 'Tag removed successfully' })
  } catch (error) {
    return apiErrorResponse(error, '製品タグを解除できませんでした')
  }
}
