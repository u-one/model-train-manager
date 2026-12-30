import type { Prisma } from '@prisma/client'

export function findLegacyComponentIds(client: Prisma.TransactionClient, brand: string, productCode: string) {
  return client.product.findMany({
    where: {
      type: 'SET_SINGLE',
      brand: { equals: brand, mode: 'insensitive' },
      parentCode: { equals: productCode, mode: 'insensitive' }
    },
    select: { id: true }
  })
}

export function findSetProduct(client: Prisma.TransactionClient, id: number) {
  return client.product.findUnique({
    where: { id },
    select: {
      type: true,
      brand: true,
      productCode: true,
      setComponents: { select: { componentProductId: true } }
    }
  })
}

export function countMatchingSets(client: Prisma.TransactionClient, brand: string, productCode: string) {
  return client.product.count({
    where: {
      type: 'SET',
      brand: { equals: brand, mode: 'insensitive' },
      productCode: { equals: productCode, mode: 'insensitive' }
    }
  })
}

export function findComponentProducts(client: Prisma.TransactionClient, ids: number[]) {
  return client.product.findMany({ where: { id: { in: ids } }, select: { id: true } })
}

export function insertComponent(client: Prisma.TransactionClient, data: Prisma.OwnedVehicleUncheckedCreateInput) {
  return client.ownedVehicle.create({ data, include: { product: true } })
}
