import type { AdminStatsApiOutput } from '@/features/admin/contracts'
import { apiJsonAs } from '@/lib/server/api-json'
import { getAdminStats } from '@/features/admin/server'
import { apiErrorResponse } from '@/lib/server/api-errors'

export async function GET() {
  try {
    return apiJsonAs<AdminStatsApiOutput>()(await getAdminStats())
  } catch (error) {
    return apiErrorResponse(error, '管理統計を取得できませんでした')
  }
}
