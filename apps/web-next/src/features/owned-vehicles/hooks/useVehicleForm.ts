import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import type { OwnedVehicleApiOutput, ProductApiOutput } from '@/lib/contracts/api'
import { defaultOwnedVehicleValues, ownedVehicleFormSchema, type OwnedVehicleFormData } from '@/lib/validations/owned-vehicle'
import { editVehicleValues } from '../application/edit-values'

type ProductOption = Pick<ProductApiOutput, 'id' | 'name' | 'brand' | 'productCode' | 'type'>

async function fetchVehicleForm(id: string | undefined, signal: AbortSignal) {
  const [detail, options] = await Promise.all([
    id ? fetch(`/api/owned-vehicles/${id}`, { signal }) : null,
    fetch('/api/products?limit=1000', { signal })
  ])
  signal.throwIfAborted()
  if (detail && !detail.ok) {
    return { redirect: detail.status === 401 ? '/auth/signin' : '/owned-vehicles' } as const
  }
  const [vehicle, list] = await Promise.all([
    detail?.json() as Promise<OwnedVehicleApiOutput> | undefined,
    options.ok ? options.json() as Promise<{ products: ProductOption[] }> : null
  ])
  return { vehicle, products: list?.products ?? [] }
}

// 利用者・編集対象が変わると呼び出し側の key でフォーム全体を初期化する。
export function useVehicleForm(id?: string) {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [vehicle, setVehicle] = useState<OwnedVehicleApiOutput | null>(null)
  const [products, setProducts] = useState<ProductOption[]>([])
  const [imageUrls, setImageUrls] = useState<string[]>([])
  const form = useForm<OwnedVehicleFormData>({
    resolver: zodResolver(ownedVehicleFormSchema),
    defaultValues: defaultOwnedVehicleValues
  })
  const { reset } = form

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    async function load() {
      try {
        const result = await fetchVehicleForm(id, signal)
        if (signal.aborted) return
        if (result.redirect) {
          router.push(result.redirect)
          return
        }
        const { vehicle: data, products } = result
        setProducts(products)
        if (data) {
          setVehicle(data)
          setImageUrls(data.imageUrls ?? [])
          reset(editVehicleValues(data))
        }
      } catch (error) {
        if (signal.aborted) return
        console.error('Failed to load vehicle form:', error)
        if (id) router.push('/owned-vehicles')
      } finally {
        if (!signal.aborted) setLoading(false)
      }
    }
    void load()
    return () => controller.abort()
  }, [id, reset, router])

  return { form, loading, vehicle, products, imageUrls, setImageUrls }
}
