import 'server-only'
import type { Tag } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import type { TagInput, TagListQuery, TagUpdate } from '../contracts'

const withProductCount = { _count: { select: { productTags: true } } } as const

function publicTag({ id, name, category, description, createdAt, updatedAt, _count }: Tag & {
  _count?: { productTags: number }
}) {
  return { id, name, category, description, createdAt, updatedAt, _count }
}

export async function listTags({ category, limit, offset, includeProductCount }: TagListQuery) {
  const where = category ? { category } : {}
  const [tags, total] = await Promise.all([
    prisma.tag.findMany({
      where,
      include: includeProductCount ? withProductCount : undefined,
      orderBy: [{ category: 'asc' }, { name: 'asc' }],
      take: limit,
      skip: offset
    }),
    prisma.tag.count({ where })
  ])
  const categories = await prisma.tag.groupBy({ by: ['category'], _count: { category: true } })
  return {
    tags: tags.map(publicTag),
    total,
    categories: categories.map(row => ({ category: row.category, count: row._count.category }))
  }
}

export async function findTag(id: number) {
  const tag = await prisma.tag.findUnique({ where: { id }, include: withProductCount })
  return tag && publicTag(tag)
}

export async function createTag({ name, category, description }: TagInput) {
  return publicTag(await prisma.tag.create({ data: { name, category, description } }))
}

export async function updateTag(id: number, { name, category, description }: TagUpdate) {
  const data = {
    ...(name === undefined ? {} : { name }),
    ...(category === undefined ? {} : { category }),
    ...(description === undefined ? {} : { description })
  }
  return publicTag(await prisma.tag.update({ where: { id }, data }))
}

export async function deleteTag(id: number) {
  const result = await prisma.tag.deleteMany({ where: { id } })
  return result.count > 0
}
