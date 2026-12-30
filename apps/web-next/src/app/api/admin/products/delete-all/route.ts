import { NextResponse } from 'next/server'
import { requireAdminDeletions } from '@/features/admin/server'
import { apiErrorResponse } from '@/lib/server/api-errors'

export async function DELETE() {
  try {
    const operations = await requireAdminDeletions()
    const result = await operations.deleteAllProductData()

    return NextResponse.json({
      ...result,
      message: 'All products and related data deleted successfully'
    })
  } catch (error) {
    return apiErrorResponse(error, '製品データを一括削除できませんでした')
  }
}
