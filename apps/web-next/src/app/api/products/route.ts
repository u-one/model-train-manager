import { NextRequest } from 'next/server'
import { registerProduct } from '@/features/owned-vehicles/register-product'
import { listProducts } from '@/features/products/server'
import { getAuthContext } from '@/lib/server/auth'
import { parseQueryParams } from '@/features/products/contracts'
import { productInputSchema } from '@/lib/contracts/product'
import { apiErrorJson, apiErrorResponse } from '@/lib/server/api-errors'
import { apiJson, apiJsonAs } from '@/lib/server/api-json'
import type { ProductListApiOutput } from '@/lib/contracts/api'

export async function GET(request: NextRequest) {
  try {
    const auth = await getAuthContext()
    const { searchParams } = new URL(request.url)
    const params = parseQueryParams(searchParams)
    const userId = auth.session?.user?.email ? auth.user?.id : null
    return apiJsonAs<ProductListApiOutput>()(await listProducts(params, userId))
  } catch (error) {
    return apiErrorResponse(error, '製品一覧を取得できませんでした')
  }
}

export async function POST(request: NextRequest) {
  try {
    const { session, user } = await getAuthContext()
    if (!session?.user?.email) {
      return apiErrorJson('ログインが必要です', 401, 'UNAUTHENTICATED')
    }
    if (!user) {
      return apiErrorJson('ユーザーが見つかりません', 404, 'NOT_FOUND')
    }

    const parsed = productInputSchema.safeParse(await request.json())
    if (!parsed.success) return apiErrorResponse(parsed.error, '入力値を確認してください')
    return apiJson(await registerProduct(parsed.data, user.id), { status: 201 })
  } catch (error) {
    return apiErrorResponse(error, '製品を作成できませんでした')
  }
}
