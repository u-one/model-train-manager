import type { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { ApiError } from '@/lib/server/api-errors'
import { classifyProductMatch, productMatchKey, productMatchQuery } from '@/lib/server/product-matching'
import { createProductRecord } from './create-record'

type Vehicle = Prisma.OwnedVehicleGetPayload<{ include: { independentVehicle: true } }>
type Independent = NonNullable<Vehicle['independentVehicle']>
interface ConversionGroup {
  brand: string
  productCode: string
  vehicles: Independent[]
}

function groupVehicles(vehicles: Vehicle[], skipped: IndependentConversionSkip[]) {
  const groups = new Map<string, ConversionGroup>()
  for (const vehicle of vehicles) {
    const independent = vehicle.independentVehicle
    if (!independent) {
      skipped.push({ ownedVehicleId: vehicle.id, reason: '独立車両ではありません' })
      continue
    }
    const brand = independent.brand?.trim()
    const productCode = independent.productCode?.trim()
    if (!brand || !productCode) {
      skipped.push({ ownedVehicleId: vehicle.id, reason: 'メーカーまたは品番が未設定です' })
      continue
    }
    const key = productMatchKey(brand, productCode)
    const group = groups.get(key)
    if (group) group.vehicles.push(independent)
    else groups.set(key, { brand, productCode, vehicles: [independent] })
  }
  return groups
}

function convertGroup({ brand, productCode, vehicles }: ConversionGroup, userId: number) {
  const first = vehicles[0]
  return prisma.$transaction(async tx => {
    const candidates = await tx.product.findMany({
      ...productMatchQuery(brand, productCode),
      select: { id: true }
    })
    const match = classifyProductMatch(candidates)
    if (match.status === 'ambiguous') {
      throw new ApiError('同じメーカー・品番の製品が複数あります', 409, 'CONFLICT')
    }
    let productId: number
    let created = false
    if (match.status === 'matched') {
      productId = match.product.id
    } else {
      const product = await createProductRecord(tx, {
        brand,
        productCode,
        type: 'SINGLE',
        name: first.name,
        description: first.description,
        realVehicles: first.vehicleType ? [{ vehicleType: first.vehicleType }] : []
      }, userId)
      productId = product.id
      created = true
    }
    const ids = vehicles.map(vehicle => vehicle.ownedVehicleId)
    // 照合後に編集・再作成された独立車両があれば、グループ全体を戻す。
    const removed = await tx.independentVehicle.deleteMany({
      where: {
        ownedVehicle: { userId },
        OR: vehicles.map(({ id, ownedVehicleId, updatedAt }) => ({ id, ownedVehicleId, updatedAt }))
      }
    })
    const linked = await tx.ownedVehicle.updateMany({ where: { userId, id: { in: ids } }, data: { productId } })
    if (removed.count !== ids.length || linked.count !== ids.length) {
      throw new ApiError('変換に失敗しました', 409, 'CONFLICT')
    }
    return created
  })
}

export interface IndependentConversionSkip {
  ownedVehicleId: number
  reason: string
}

export interface IndependentConversionResult {
  createdProductCount: number
  linkedExistingProductCount: number
  convertedVehicleCount: number
  skipped: IndependentConversionSkip[]
}

// 独立車両をメーカー+品番(大文字小文字無視)でまとめ、製品を作成または既存製品へ紐付ける。グループ単位でトランザクションを分け、失敗したグループはスキップとして返す。
export async function convertIndependentVehiclesToProducts(
  ownedVehicleIds: number[],
  userId: number
): Promise<IndependentConversionResult> {
  const vehicles = await prisma.ownedVehicle.findMany({
    where: { id: { in: ownedVehicleIds }, userId },
    include: { independentVehicle: true },
    orderBy: { id: 'asc' }
  })
  if (vehicles.length !== ownedVehicleIds.length) {
    throw new ApiError('一部の保有車両が見つかりません', 404, 'NOT_FOUND')
  }

  const result: IndependentConversionResult = {
    createdProductCount: 0,
    linkedExistingProductCount: 0,
    convertedVehicleCount: 0,
    skipped: []
  }
  const groups = groupVehicles(vehicles, result.skipped)
  for (const group of groups.values()) {
    try {
      const outcome = await convertGroup(group, userId)
      if (outcome) result.createdProductCount++
      else result.linkedExistingProductCount++
      result.convertedVehicleCount += group.vehicles.length
    } catch (error) {
      const reason = error instanceof ApiError ? error.message : '変換に失敗しました'
      if (!(error instanceof ApiError)) console.error('Independent vehicle conversion error:', error)
      for (const { ownedVehicleId } of group.vehicles) result.skipped.push({ ownedVehicleId, reason })
    }
  }

  return result
}
