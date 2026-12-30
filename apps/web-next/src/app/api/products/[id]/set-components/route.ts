import { listSetComponents, createSetComponent } from '@/features/products/server'
import { NextRequest, NextResponse } from 'next/server'
import { getAuthContext, getAuthSession } from '@/lib/server/auth'
import { componentInputSchema } from '@/features/products/contracts'
import { apiErrorJson, apiErrorResponse } from '@/lib/server/api-errors'

// セットの構成車両一覧取得
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const resolvedParams = await params
    const productId = Number(resolvedParams.id)
    if (!Number.isSafeInteger(productId) || productId < 1) return apiErrorJson('製品IDが不正です', 400, 'VALIDATION_ERROR')

    const components = await listSetComponents(productId, await getAuthSession())
    return NextResponse.json({ components })
  } catch (error) {
    return apiErrorResponse(error, 'セット構成を取得できませんでした')
  }
}

// セット構成車両の追加・更新
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { session, user } = await getAuthContext()
    if (!session?.user?.email) {
      return apiErrorJson('ログインが必要です', 401, 'UNAUTHENTICATED')
    }
    if (!user) {
      return apiErrorJson('ユーザーが見つかりません', 404, 'NOT_FOUND')
    }

    const resolvedParams = await params
    const productId = Number(resolvedParams.id)
    if (!Number.isSafeInteger(productId) || productId < 1) return apiErrorJson('製品IDが不正です', 400, 'VALIDATION_ERROR')
    const { componentData } = componentInputSchema.parse(await request.json())

    const component = await createSetComponent(productId, componentData, user.id)
    return NextResponse.json(component, { status: 201 })
  } catch (error) {
    return apiErrorResponse(error, '構成製品を作成できませんでした')
  }
}
