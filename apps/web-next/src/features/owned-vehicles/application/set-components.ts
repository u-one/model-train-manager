import type { Prisma, StorageCondition, VehicleStatus } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { setMarker } from '../domain/set-marker'
import {
  countMatchingSets, findLegacyComponentIds, findComponentProducts, findSetProduct, insertComponent
} from '../infrastructure/set-components'

export async function autoRegisterSetComponents(
  productId: number,
  userId: number,
  parentSetOwnedVehicleId: number,
  setName: string,
  managementId: string,
  currentStatus: VehicleStatus,
  storageCondition: StorageCondition,
  purchaseDate: Date | null,
  client: Prisma.TransactionClient = prisma
) {
  const product = await findSetProduct(client, productId)
  if (product?.type !== 'SET') return []

  // 旧品番はメーカーと品番でセットを一意に特定できる場合だけ補完に使う。
  const { brand, productCode, setComponents } = product
  const ids = new Set(setComponents.map(component => component.componentProductId))
  if (productCode && await countMatchingSets(client, brand, productCode) === 1) {
    const legacy = await findLegacyComponentIds(client, brand, productCode)
    for (const component of legacy) ids.add(component.id)
  }
  if (!ids.size) return []

  const products = await findComponentProducts(client, [...ids])
  const vehicles = []
  for (const component of products) {
    vehicles.push(await insertComponent(client, {
      userId,
      productId: component.id,
      parentSetOwnedVehicleId,
      managementId: '',
      currentStatus,
      storageCondition,
      purchaseDate,
      purchasePriceIncludingTax: null,
      notes: `${setMarker(setName, managementId)}の構成車両`
    }))
  }
  return vehicles
}
