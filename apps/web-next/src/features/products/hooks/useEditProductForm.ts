import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import type { ProductApiOutput } from '@/lib/contracts/api'
import { editProductValues } from '../application/edit-values'
import { useProductForm } from './useProductForm'

export function useEditProductForm(id: string) {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [product, setProduct] = useState<ProductApiOutput | null>(null)
  const state = useProductForm({ id })
  const { form: { reset }, setImageUrls, setSelectedTags } = state

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    async function loadProduct() {
      try {
        const response = await fetch(`/api/products/${id}`, { signal })
        if (signal.aborted) return
        if (!response.ok) {
          router.push('/products')
          return
        }
        const data: ProductApiOutput = await response.json()
        if (signal.aborted) return
        setProduct(data)
        setImageUrls(data.imageUrls ?? [])
        setSelectedTags(data.productTags?.map(productTag => productTag.tagId) ?? [])
        reset(editProductValues(data))
      } catch (error) {
        if (signal.aborted) return
        console.error('Failed to fetch product:', error)
        router.push('/products')
      } finally {
        if (!signal.aborted) setLoading(false)
      }
    }
    void loadProduct()
    return () => controller.abort()
  }, [id, router, reset, setImageUrls, setSelectedTags])

  return { ...state, loading, product }
}
