import { NextRequest } from 'next/server'
import { createOwnedVehicle, getVehiclePage } from '@/features/owned-vehicles/server'
import { getAuthContext } from '@/lib/server/auth'
import { parseOwnedVehicleQuery } from '@/features/owned-vehicles/contracts'
import { ownedVehicleInputSchema } from '@/lib/contracts/owned-vehicle'
import { apiErrorJson, apiErrorResponse } from '@/lib/server/api-errors'
import { apiJson, apiJsonAs } from '@/lib/server/api-json'
import type { AdminOwnedVehicleListApiOutput, OwnedVehicleListApiOutput } from '@/lib/contracts/api'

export async function GET(request: NextRequest) {
  try {
    const auth = await getAuthContext()
    if (!auth.session?.user?.email) {
      return apiErrorJson('ログインが必要です', 401, 'UNAUTHENTICATED')
    }

    const { searchParams } = new URL(request.url)
    const query = parseOwnedVehicleQuery(searchParams)
    const includeUserAndProduct = searchParams.get('includeUserAndProduct') === 'true'
    const result = await getVehiclePage(auth, query, includeUserAndProduct)
    return apiJsonAs<OwnedVehicleListApiOutput | AdminOwnedVehicleListApiOutput>()(result)
  } catch (error) {
    return apiErrorResponse(error, '保有車両一覧を取得できませんでした')
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await getAuthContext()
    if (!auth.session?.user?.email) {
      return apiErrorJson('ログインが必要です', 401, 'UNAUTHENTICATED')
    }

    const user = auth.user

    if (!user) {
      return apiErrorJson('ユーザーが見つかりません', 404, 'NOT_FOUND')
    }

    const parsed = ownedVehicleInputSchema.safeParse(await request.json())
    if (!parsed.success) return apiErrorResponse(parsed.error, '入力値を確認してください')
    const { vehicle, componentOwnedVehicles } = await createOwnedVehicle(parsed.data, user.id)
    return apiJson(componentOwnedVehicles.length ? { ...vehicle, componentOwnedVehicles } : vehicle, { status: 201 })
  } catch (error) {
    return apiErrorResponse(error, '保有車両を作成できませんでした')
  }
}
