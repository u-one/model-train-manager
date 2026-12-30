import { NextRequest, NextResponse } from 'next/server'
import { getVehicleDetail, deleteVehicle } from '@/features/owned-vehicles/server'
import { getAuthContext } from '@/lib/server/auth'
import { ownedVehicleInputSchema } from '@/lib/contracts/owned-vehicle'
import { ApiError, apiErrorJson, apiErrorResponse } from '@/lib/server/api-errors'
import { linkProductToOwnedVehicle } from '@/lib/server/products'
import { updateOwnedVehicle, updateOwnedVehicleImageUrls } from '@/lib/server/owned-vehicles'
import { apiJson, apiJsonAs } from '@/lib/server/api-json'
import { authorizeImageEntity, imageUrlBelongsToEntity } from '@/lib/server/image-auth'
import { z } from 'zod'
import type { OwnedVehicleDetailApiOutput } from '@/lib/contracts/api'

interface RouteParams {
  params: Promise<{ id: string }>
}

const linkProductSchema = z.object({ productId: z.number().int().positive() }).strict()
const updateImagesSchema = z.object({
  imageUrls: z.array(z.string().trim().min(1).max(2048)).max(100)
}).strict()
const patchSchema = z.union([linkProductSchema, updateImagesSchema])

async function patchOwnedVehicle(request: NextRequest, id: number, userId: number) {
  const parsed = patchSchema.safeParse(await request.json())
  if (!parsed.success) return apiErrorResponse(parsed.error, '更新内容を確認してください')
  if ('imageUrls' in parsed.data) {
    const access = await authorizeImageEntity('owned-vehicle', String(id))
    if (!access.ok) return apiErrorJson(access.error, access.status, access.code)
    if (parsed.data.imageUrls.some(url => !imageUrlBelongsToEntity(url, access))) {
      return apiErrorJson('対象車両の画像URLを指定してください', 400, 'VALIDATION_ERROR')
    }
    return apiJson(await updateOwnedVehicleImageUrls(id, parsed.data.imageUrls, userId))
  }
  return apiJson(await linkProductToOwnedVehicle(parsed.data.productId, id, userId))
}

async function requireVehicleRequest(params: RouteParams['params']) {
  const auth = await getAuthContext()
  if (!auth.session?.user?.email) {
    throw new ApiError('ログインが必要です', 401, 'UNAUTHENTICATED')
  }

  const user = auth.user

  if (!user) {
    throw new ApiError('ユーザーが見つかりません', 404, 'NOT_FOUND')
  }

  const { id: idStr } = await params
  const id = Number(idStr)
  if (!Number.isSafeInteger(id) || id < 1) throw new ApiError('保有車両IDが不正です', 400, 'VALIDATION_ERROR')

  return { id, userId: user.id }
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { id, userId } = await requireVehicleRequest(params)
    return apiJsonAs<OwnedVehicleDetailApiOutput>()(await getVehicleDetail(id, userId))
  } catch (error) {
    return apiErrorResponse(error, '保有車両を取得できませんでした')
  }
}

export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const { id, userId } = await requireVehicleRequest(params)
    const parsed = ownedVehicleInputSchema.safeParse(await request.json())
    if (!parsed.success) return apiErrorResponse(parsed.error, '入力値を確認してください')
    const updatedVehicle = await updateOwnedVehicle(id, parsed.data, userId)
    return apiJson(updatedVehicle)
  } catch (error) {
    return apiErrorResponse(error, '保有車両を更新できませんでした')
  }
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const { id, userId } = await requireVehicleRequest(params)
    await deleteVehicle(id, userId)
    return NextResponse.json({ message: 'Owned vehicle deleted successfully' })
  } catch (error) {
    return apiErrorResponse(error, '保有車両を削除できませんでした')
  }
}

export async function PATCH(request: NextRequest, { params }: RouteParams) {
  try {
    const { id, userId } = await requireVehicleRequest(params)
    return await patchOwnedVehicle(request, id, userId)
  } catch (error) {
    return apiErrorResponse(error, '保有車両を更新できませんでした')
  }
}
