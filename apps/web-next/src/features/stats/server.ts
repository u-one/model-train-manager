import 'server-only'
import { getAuthContext } from '@/lib/server/auth'
import { ApiError } from '@/lib/server/api-errors'
import { loadUserStats } from './infrastructure/user'

export { getPublicStats } from './infrastructure/public'

export async function getUserStats() {
  const { session, user } = await getAuthContext()
  if (!session?.user?.email) throw new ApiError('ログインが必要です', 401, 'UNAUTHENTICATED')
  if (!user) throw new ApiError('ユーザーが見つかりません', 404, 'NOT_FOUND')
  return loadUserStats(user.id, new Date(Date.now() - 7 * 24 * 60 * 60 * 1000))
}
