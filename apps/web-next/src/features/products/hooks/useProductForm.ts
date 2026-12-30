import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { defaultProductValues, productFormSchema, type ProductFormData } from '@/lib/validations/product'
import { productFormToApiInput } from '@/lib/forms/product'
import { getApiErrorMessage } from '@/lib/forms/api-error'

type SaveOptions = {
  id?: string
  linkOwnedVehicleId?: number
  setProductIds?: number[]
}

export function useProductForm({ id, linkOwnedVehicleId, setProductIds }: SaveOptions) {
  const router = useRouter()
  const form = useForm<ProductFormData>({ resolver: zodResolver(productFormSchema), defaultValues: defaultProductValues })
  const [selectedTags, setSelectedTags] = useState<number[]>([])
  const [imageUrls, setImageUrls] = useState<string[]>([])
  const active = useRef<AbortController | null>(null)
  useEffect(() => () => active.current?.abort(), [id])
  const target = id
    ? { path: `/api/products/${id}`, method: 'PUT', fallback: '製品の更新に失敗しました' }
    : { path: '/api/products', method: 'POST', fallback: '製品の作成に失敗しました' }

  async function onSubmit(data: ProductFormData) {
    active.current?.abort()
    const controller = new AbortController()
    active.current = controller
    const { signal } = controller
    const { path, method, fallback } = target
    try {
      const body = productFormToApiInput(data, { imageUrls, tagIds: selectedTags, linkOwnedVehicleId, setProductIds })
      const response = await fetch(path, {
        method,
        signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      })
      if (signal.aborted) return
      if (!response.ok) {
        const message = await getApiErrorMessage(response, fallback)
        if (!signal.aborted) alert(message)
        return
      }
      const productId = id ?? (await response.json()).id
      if (!signal.aborted) router.push(linkOwnedVehicleId ? `/owned-vehicles/${linkOwnedVehicleId}` : `/products/${productId}`)
    } catch (error) {
      if (signal.aborted) return
      console.error(fallback, error)
      alert(fallback)
    }
  }

  return {
    form, onSubmit, isSubmitting: form.formState.isSubmitting,
    selectedTags, setSelectedTags, imageUrls, setImageUrls
  }
}
