import { prisma } from '@/lib/prisma'
import { ApiError } from '@/lib/server/api-errors'
import type { TagChange } from '../contracts'
import * as tags from '../infrastructure/tags'

function missingProduct() {
  return new ApiError('製品が見つかりません', 404, 'NOT_FOUND')
}

export async function getProductTags(id: number) {
  const result = await tags.readTags(id, true)
  if (!result) throw missingProduct()
  return result
}

export async function addProductTag(id: number, tagId: number) {
  if (!await tags.findProduct(id)) throw missingProduct()
  if (!await tags.findTag(tagId)) throw new ApiError('タグが見つかりません', 404, 'NOT_FOUND')
  await tags.insertTag(id, tagId)
}

export async function removeProductTag(id: number, tagId: number) {
  const result = await tags.removeTag(id, tagId)
  if (!result.count) throw new ApiError('製品にこのタグは設定されていません', 404, 'NOT_FOUND')
}

function applyTags({ productIds, tagIds, mode }: TagChange) {
  return prisma.$transaction(async tx => {
    if (mode === 'remove') {
      await tags.clearTags(tx, productIds, tagIds)
      return
    }
    if (mode === 'replace') await tags.clearTags(tx, productIds)
    if (tagIds.length) await tags.insertTags(tx, productIds, tagIds)
  })
}

export async function replaceProductTags(id: number, tagIds: number[]) {
  if (!await tags.findProduct(id)) throw missingProduct()
  await applyTags({ productIds: [id], tagIds, mode: 'replace' })
  return (await tags.readTags(id, false)) ?? []
}

export async function updateProductTags(change: TagChange) {
  const products = await tags.findProducts(change.productIds)
  if (products.length !== change.productIds.length) {
    throw new ApiError('一部の製品が見つかりません', 404, 'NOT_FOUND')
  }
  const existingTags = await tags.findTags(change.tagIds)
  if (existingTags.length !== change.tagIds.length) {
    throw new ApiError('一部のタグが見つかりません', 404, 'NOT_FOUND')
  }
  await applyTags(change)
  return products.length
}
