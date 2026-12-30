import 'server-only'
import * as deletions from './application/data-management'
import { requireAdmin } from '@/lib/admin-auth'
import { listUsers } from './infrastructure/users'
import { countAdminStats } from './infrastructure/statistics'

export async function getAdminUsers() {
  await requireAdmin()
  return { users: await listUsers() }
}

export async function getAdminStats() {
  await requireAdmin()
  return countAdminStats(new Date(Date.now() - 7 * 24 * 60 * 60 * 1000))
}

export async function requireAdminDeletions() {
  await requireAdmin()
  return deletions
}
