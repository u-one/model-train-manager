import { NextResponse } from 'next/server'
import { getPublicStats } from '@/features/stats/server'
import { apiErrorResponse } from '@/lib/server/api-errors'

export async function GET() {
  try {
    return NextResponse.json(await getPublicStats())
  } catch (error) {
    return apiErrorResponse(error, '公開統計を取得できませんでした')
  }
}
