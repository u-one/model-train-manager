import { removeVehicle } from '../infrastructure/save'
import { ApiError } from '@/lib/server/api-errors'

export async function deleteVehicle(id: number, userId: number) {
  const result = await removeVehicle(id, userId)
  if (!result.count) throw new ApiError('保有車両が見つかりません', 404, 'NOT_FOUND')
}
