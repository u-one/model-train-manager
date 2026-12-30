import { NextRequest, NextResponse } from 'next/server'
import { deleteImage } from '@/features/images/server'
import { apiErrorJson, apiErrorResponse } from '@/lib/server/api-errors'

interface RouteParams {
  params: Promise<{ key: string }>
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const { key } = await params

    if (!key) {
      return apiErrorJson('画像キーが指定されていません', 400, 'VALIDATION_ERROR')
    }

    const candidates = new Set([key])
    try {
      candidates.add(decodeURIComponent(key))
    } catch {
      // すでにデコード済みの値はそのまま照合する
    }

    const entityType = request.nextUrl.searchParams.get('entityType')
    const entityId = request.nextUrl.searchParams.get('entityId')
    await deleteImage(candidates, entityType, entityId)
    return NextResponse.json({
      message: 'Image deleted successfully'
    })

  } catch (error) {
    return apiErrorResponse(error, '画像の削除に失敗しました')
  }
}
