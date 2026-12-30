import 'server-only'
import { requireAdmin } from '@/lib/admin-auth'
import { prisma } from '@/lib/prisma'

export async function checkDatabase() {
  await requireAdmin()
  // 共有クライアントの接続はリクエスト終了時に切断しない。
  const [userCount, productCount] = await Promise.all([prisma.user.count(), prisma.product.count()])
  return { userCount, productCount, timestamp: new Date().toISOString() }
}
