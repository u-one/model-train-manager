import { useEffect, useState } from 'react'
import type { Tag } from '@/types/domain'

interface Category {
  category: string
  count: number
}

export function useTagCategories() {
  const [tags, setTags] = useState<Tag[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [expandedCategories, setExpanded] = useState(new Set<string>())

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    async function load() {
      try {
        const response = await fetch('/api/tags?limit=1000', { signal })
        if (!response.ok) throw new Error('タグの取得に失敗しました')
        const data: { tags?: Tag[]; categories?: Category[] } = await response.json()
        if (signal.aborted) return
        const list = data.categories ?? []
        setTags(data.tags ?? [])
        setCategories(list)
        setExpanded(new Set(list.map(item => item.category)))
      } catch (error) {
        if (!signal.aborted) console.error('Failed to fetch tags:', error)
      } finally {
        if (!signal.aborted) setLoading(false)
      }
    }
    void load()
    return () => controller.abort()
  }, [])

  const toggleCategory = (category: string) => setExpanded(previous => {
    const next = new Set(previous)
    if (next.has(category)) next.delete(category)
    else next.add(category)
    return next
  })
  const getTagsByCategory = (category: string) => tags.filter(tag => tag.category === category)
  return { tags, categories, loading, expandedCategories, toggleCategory, getTagsByCategory }
}
