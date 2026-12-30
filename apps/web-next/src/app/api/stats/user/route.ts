import { NextResponse } from 'next/server'
import { getUserStats } from '@/features/stats/server'
import { apiErrorResponse } from '@/lib/server/api-errors'

export async function GET() {
  try {
    return NextResponse.json(await getUserStats())
  } catch (error) {
    return apiErrorResponse(error, 'ユーザー統計を取得できませんでした')
  }
}
