import { NextRequest, NextResponse } from 'next/server'
import { tagUpdateSchema } from '@/features/tags/contracts'
import { findTag, requireTagAdmin } from '@/features/tags/server'
import type { AdminTagApiOutput } from '@/lib/contracts/api'
import { ApiError, apiErrorJson, apiErrorResponse } from '@/lib/server/api-errors'
import { apiJsonAs } from '@/lib/server/api-json'

type RouteParams = { params: Promise<{ id: string }> }

async function readTagId(params: RouteParams['params']) {
  const id = Number((await params).id)
  if (!Number.isSafeInteger(id) || id < 1) throw new ApiError('タグIDが不正です', 400, 'VALIDATION_ERROR')
  return id
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const tag = await findTag(await readTagId(params))
    if (!tag) return apiErrorJson('タグが見つかりません', 404, 'NOT_FOUND')
    return apiJsonAs<AdminTagApiOutput>()(tag)
  } catch (error) {
    return apiErrorResponse(error, 'タグを取得できませんでした')
  }
}

export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const { updateTag } = await requireTagAdmin()
    const id = await readTagId(params)
    const input = tagUpdateSchema.parse(await request.json())
    return apiJsonAs<AdminTagApiOutput>()(await updateTag(id, input))
  } catch (error) {
    return apiErrorResponse(error, 'タグを更新できませんでした')
  }
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const { deleteTag } = await requireTagAdmin()
    const deleted = await deleteTag(await readTagId(params))
    if (!deleted) return apiErrorJson('タグが見つかりません', 404, 'NOT_FOUND')
    return NextResponse.json({ message: 'Tag deleted successfully' })
  } catch (error) {
    return apiErrorResponse(error, 'タグを削除できませんでした')
  }
}
