import { NextRequest, NextResponse } from 'next/server'
import { getStorage } from '@/lib/storage'
import { resolveLegacyImage } from '@/lib/server/legacy-image'
import {
  authorizeImageEntity,
  imageUrlBelongsToEntity
} from '@/lib/server/image-auth'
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
    let imageToDelete: string | undefined

    if (entityType && entityId) {
      const access = await authorizeImageEntity(entityType, entityId)
      if (!access.ok) {
        return apiErrorJson(access.error, access.status, access.code)
      }
      imageToDelete = [...candidates].find(candidate => imageUrlBelongsToEntity(candidate, access))
    } else {
      imageToDelete = await resolveLegacyImage(candidates)
    }

    if (!imageToDelete) {
      return apiErrorJson('画像が対象データに登録されていません', 404, 'NOT_FOUND')
    }

    // ストレージから削除
    const storage = getStorage()
    await storage.delete(imageToDelete)

    return NextResponse.json({
      message: 'Image deleted successfully'
    })

  } catch (error) {
    return apiErrorResponse(error, '画像の削除に失敗しました')
  }
}
