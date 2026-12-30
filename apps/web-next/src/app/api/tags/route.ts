import { NextRequest } from 'next/server'
import { tagInputSchema, tagListQuerySchema } from '@/features/tags/contracts'
import { listTags, requireTagAdmin } from '@/features/tags/server'
import type { AdminTagApiOutput, TagListApiOutput } from '@/lib/contracts/api'
import { apiErrorResponse } from '@/lib/server/api-errors'
import { apiJsonAs } from '@/lib/server/api-json'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const query = tagListQuerySchema.parse(Object.fromEntries(searchParams))
    return apiJsonAs<TagListApiOutput>()(await listTags(query))
  } catch (error) {
    return apiErrorResponse(error, 'タグ一覧を取得できませんでした')
  }
}

export async function POST(request: NextRequest) {
  try {
    const { createTag } = await requireTagAdmin()
    const input = tagInputSchema.parse(await request.json())
    return apiJsonAs<AdminTagApiOutput>()(await createTag(input), { status: 201 })
  } catch (error) {
    return apiErrorResponse(error, 'タグを作成できませんでした')
  }
}
