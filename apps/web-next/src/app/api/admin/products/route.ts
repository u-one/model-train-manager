import { NextRequest, NextResponse } from 'next/server'
import { productIdsSchema } from '@/features/admin/deletion-contracts'
import { apiErrorResponse } from '@/lib/server/api-errors'
import { requireAdminDeletions } from '@/features/admin/server'

export async function DELETE(request: NextRequest) {
  try {
    const { deleteProductsByIds } = await requireAdminDeletions()
    const parsed = productIdsSchema.safeParse(await request.json())
    if (!parsed.success) return apiErrorResponse(parsed.error, '削除する製品IDを確認してください')
    const { productIds } = parsed.data
    const result = await deleteProductsByIds(productIds)

    console.log(`Admin deleted ${result.deletedCount} products, requested IDs:`, productIds)

    return NextResponse.json({
      success: true,
      deletedCount: result.deletedCount,
      message: `${result.deletedCount}件の製品を削除しました`
    })

  } catch (error) {
    return apiErrorResponse(error, '製品を一括削除できませんでした')
  }
}
