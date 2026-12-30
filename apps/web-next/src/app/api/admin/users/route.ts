import type { AdminUsersApiOutput } from '@/features/admin/contracts'
import { apiJsonAs } from '@/lib/server/api-json'
import { getAdminUsers } from '@/features/admin/server'
import { apiErrorResponse } from '@/lib/server/api-errors'

export async function GET() {
  try {
    return apiJsonAs<AdminUsersApiOutput>()(await getAdminUsers())
  } catch (error) {
    return apiErrorResponse(error, 'ユーザー一覧を取得できませんでした')
  }
}
