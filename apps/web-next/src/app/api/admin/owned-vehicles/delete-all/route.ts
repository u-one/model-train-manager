import { NextResponse } from 'next/server'
import { requireAdminDeletions } from '@/features/admin/server'
import { apiErrorResponse } from '@/lib/server/api-errors'

export async function DELETE() {
  try {
    const operations = await requireAdminDeletions()
    const result = await operations.deleteAllOwnedVehicles()

    return NextResponse.json({
      ...result,
      message: 'All owned vehicles and related maintenance records deleted successfully'
    })
  } catch (error) {
    return apiErrorResponse(error, '保有車両を一括削除できませんでした')
  }
}
