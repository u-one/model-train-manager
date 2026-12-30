import { ApiError } from '@/lib/server/api-errors'
import { setMarker } from '../domain/set-marker'
import { findOwnedComponents, findVehicleDetail } from '../infrastructure/detail'

export async function getVehicleDetail(id: number, userId: number) {
  const vehicle = await findVehicleDetail(id, userId)
  if (!vehicle) throw new ApiError('保有車両が見つかりません', 404, 'NOT_FOUND')

  const { product, managementId } = vehicle
  const componentOwnedVehicles = product?.type === 'SET'
    ? await findOwnedComponents(id, userId, product, setMarker(product.name, managementId))
    : []
  return { ...vehicle, componentOwnedVehicles }
}
