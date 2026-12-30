import { NextRequest, NextResponse } from 'next/server'
import { ownedVehicleIdsSchema } from '@/features/admin/deletion-contracts'
import { apiErrorResponse } from '@/lib/server/api-errors'
import { requireAdminDeletions } from '@/features/admin/server'

export async function DELETE(request: NextRequest) {
  try {
    const { deleteOwnedVehiclesByIds } = await requireAdminDeletions()
    const parsed = ownedVehicleIdsSchema.safeParse(await request.json())
    if (!parsed.success) return apiErrorResponse(parsed.error, '削除する保有車両IDを確認してください')
    const { ownedVehicleIds } = parsed.data
    const result = await deleteOwnedVehiclesByIds(ownedVehicleIds)

    console.log(`Admin deleted ${result.deletedCount} owned vehicles:`, ownedVehicleIds)

    return NextResponse.json({
      success: true,
      deletedCount: result.deletedCount,
      message: `${result.deletedCount}件の保有車両を削除しました`
    })

  } catch (error) {
    return apiErrorResponse(error, '保有車両を一括削除できませんでした')
  }
}
