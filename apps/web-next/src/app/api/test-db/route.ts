import { NextResponse } from 'next/server'
import { checkDatabase } from '@/features/diagnostics/server'
import { apiErrorResponse } from '@/lib/server/api-errors'

export async function GET() {
  try {
    return NextResponse.json({
      success: true,
      message: 'データベース接続成功',
      data: await checkDatabase()
    })
  } catch (error) {
    return apiErrorResponse(error, 'データベース接続を確認できませんでした')
  }
}
