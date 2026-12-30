import { NextRequest, NextResponse } from 'next/server'
import { registrationSchema } from '@/features/auth/contracts'
import { registerUser } from '@/features/auth/server'
import { apiErrorResponse } from '@/lib/server/api-errors'

export async function POST(request: NextRequest) {
  try {
    const parsed = registrationSchema.safeParse(await request.json())
    if (!parsed.success) return apiErrorResponse(parsed.error, '入力値を確認してください')
    const user = await registerUser(parsed.data)
    return NextResponse.json({
      message: 'ユーザー登録が完了しました',
      user
    }, { status: 201 })
  } catch (error) {
    return apiErrorResponse(error, 'ユーザー登録中にエラーが発生しました')
  }
}
