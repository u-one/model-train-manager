import { NextRequest } from 'next/server'
import { addMaintenanceRecord } from '@/features/maintenance/server'
import { getAuthContext } from '@/lib/server/auth'
import { maintenanceRecordInputSchema } from '@/lib/contracts/maintenance-record'
import { apiErrorJson, apiErrorResponse } from '@/lib/server/api-errors'
import { apiJson } from '@/lib/server/api-json'

interface RouteParams {
  params: Promise<{ id: string }>
}

export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const auth = await getAuthContext()
    if (!auth.session?.user?.email) return apiErrorJson('ログインが必要です', 401, 'UNAUTHENTICATED')
    if (!auth.user) return apiErrorJson('ユーザーが見つかりません', 404, 'NOT_FOUND')

    const { id: idStr } = await params
    const id = Number(idStr)
    if (!Number.isSafeInteger(id) || id < 1) return apiErrorJson('保有車両IDが不正です', 400, 'VALIDATION_ERROR')

    const parsed = maintenanceRecordInputSchema.safeParse(await request.json())
    if (!parsed.success) return apiErrorResponse(parsed.error, '入力値を確認してください')

    const record = await addMaintenanceRecord(id, auth.user.id, parsed.data)
    return apiJson(record, { status: 201 })
  } catch (error) {
    return apiErrorResponse(error, '整備記録を追加できませんでした')
  }
}
