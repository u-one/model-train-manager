import 'server-only'
import { prisma } from '@/lib/prisma'

export async function checkDatabase() {
  // 共有クライアントの接続はリクエスト終了時に切断しない。
  const userCount = await prisma.user.count()
  const productCount = await prisma.product.count()
  return { userCount, productCount, timestamp: new Date().toISOString() }
}
