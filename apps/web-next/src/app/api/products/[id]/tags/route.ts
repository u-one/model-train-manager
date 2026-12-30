import { NextRequest, NextResponse } from 'next/server'
import { getProductTags, replaceProductTags, addProductTag } from '@/features/products/server'
import { getAuthContext } from '@/lib/server/auth'
import { replaceTagsSchema, addTagSchema } from '@/features/products/contracts'
import { apiErrorJson, apiErrorResponse } from '@/lib/server/api-errors'

type RouteParams = {
  params: Promise<{
    id: string
  }>
}

// 製品のタグ一覧取得
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { id: idStr } = await params
    const id = Number(idStr)
    if (!Number.isSafeInteger(id) || id < 1) return apiErrorJson('製品IDが不正です', 400, 'VALIDATION_ERROR')

    const tags = await getProductTags(id)
    return NextResponse.json({ tags })
  } catch (error) {
    return apiErrorResponse(error, '製品タグを取得できませんでした')
  }
}

// 製品のタグ更新（一括置き換え）
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const auth = await getAuthContext()
    if (!auth.session?.user?.email) {
      return apiErrorJson('ログインが必要です', 401, 'UNAUTHENTICATED')
    }

    const { id: idStr } = await params
    const id = Number(idStr)
    if (!Number.isSafeInteger(id) || id < 1) return apiErrorJson('製品IDが不正です', 400, 'VALIDATION_ERROR')
    const { tagIds } = replaceTagsSchema.parse(await request.json())

    const tags = await replaceProductTags(id, tagIds)
    return NextResponse.json({ tags })
  } catch (error) {
    return apiErrorResponse(error, '製品タグを更新できませんでした')
  }
}

// 製品にタグを追加
export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const auth = await getAuthContext()
    if (!auth.session?.user?.email) {
      return apiErrorJson('ログインが必要です', 401, 'UNAUTHENTICATED')
    }

    const { id: idStr } = await params
    const id = Number(idStr)
    if (!Number.isSafeInteger(id) || id < 1) return apiErrorJson('製品IDが不正です', 400, 'VALIDATION_ERROR')
    const { tagId } = addTagSchema.parse(await request.json())

    await addProductTag(id, tagId)
    return NextResponse.json({ message: 'Tag added successfully' }, { status: 201 })
  } catch (error) {
    return apiErrorResponse(error, '製品タグを追加できませんでした')
  }
}
