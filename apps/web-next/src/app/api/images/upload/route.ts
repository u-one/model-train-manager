import { NextRequest, NextResponse } from 'next/server'
import { uploadImage } from '@/features/images/server'
import { apiErrorJson, apiErrorResponse } from '@/lib/server/api-errors'

export async function POST(request: NextRequest) {
  try {
    // FormDataを取得
    const formData = await request.formData()
    const fileValue = formData.get('file')
    const entityTypeValue = formData.get('entityType')
    const entityIdValue = formData.get('entityId')

    if (!(fileValue instanceof File)) {
      return apiErrorJson('ファイルが選択されていません', 400, 'VALIDATION_ERROR')
    }

    const result = await uploadImage(
      fileValue,
      typeof entityTypeValue === 'string' ? entityTypeValue : null,
      typeof entityIdValue === 'string' ? entityIdValue : null
    )
    return NextResponse.json(result)
  } catch (error) {
    return apiErrorResponse(error, '画像のアップロードに失敗しました')
  }
}
