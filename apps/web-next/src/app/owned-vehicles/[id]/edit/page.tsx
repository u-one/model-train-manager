'use client'

import { use, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import AuthGuard from '@/components/AuthGuard'
import OwnedVehicleFormFields, { type VehicleProductOption } from '@/components/owned-vehicles/OwnedVehicleFormFields'
import { defaultOwnedVehicleValues, ownedVehicleFormSchema, type OwnedVehicleFormData } from '@/lib/validations/owned-vehicle'
import type { OwnedVehicleApiOutput } from '@/lib/contracts/api'
import { editVehicleValues, vehicleIdentity, useVehicleUpdate } from '@/features/owned-vehicles/ui'

export default function EditOwnedVehiclePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const { data: session, status } = useSession()
  return <VehicleEditor key={JSON.stringify([id, session?.user?.email])} id={id} status={status} />
}

function VehicleEditor({ id, status }: { id: string; status: 'loading' | 'authenticated' | 'unauthenticated' }) {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [vehicle, setVehicle] = useState<OwnedVehicleApiOutput | null>(null)
  const [products, setProducts] = useState<VehicleProductOption[]>([])
  const [imageUrls, setImageUrls] = useState<string[]>([])
  const form = useForm<OwnedVehicleFormData>({
    resolver: zodResolver(ownedVehicleFormSchema),
    defaultValues: defaultOwnedVehicleValues
  })
  const { reset, formState: { isSubmitting } } = form

  useEffect(() => {
    if (status === 'loading') return
    if (status === 'unauthenticated') {
      router.push('/auth/signin')
      return
    }
    let cancelled = false
    async function loadData() {
      try {
        const [vehicleResponse, productsResponse] = await Promise.all([
          fetch(`/api/owned-vehicles/${id}`),
          fetch('/api/products?limit=1000')
        ])
        if (cancelled) return
        if (!vehicleResponse.ok) {
          router.push(vehicleResponse.status === 401 ? '/auth/signin' : '/owned-vehicles')
          return
        }
        const [vehicleData, productsData] = await Promise.all([
          vehicleResponse.json() as Promise<OwnedVehicleApiOutput>,
          readProductOptions(productsResponse)
        ])
        if (cancelled) return
        setVehicle(vehicleData)
        setImageUrls(vehicleData.imageUrls ?? [])
        setProducts(productsData)
        reset(editVehicleValues(vehicleData))
      } catch (error) {
        if (cancelled) return
        console.error('Failed to fetch owned vehicle:', error)
        router.push('/owned-vehicles')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void loadData()
    return () => { cancelled = true }
  }, [id, reset, router, status])

  const onSubmit = useVehicleUpdate(id, imageUrls)

  if (status === 'loading' || loading) return <AuthGuard requireAuth><div className="container mx-auto px-4 py-8"><div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600 mx-auto" /></div></AuthGuard>
  if (status !== 'authenticated' || !vehicle) return null
  const { vehicleName } = vehicleIdentity(vehicle)

  return (
    <AuthGuard requireAuth>
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          <header className="mb-6">
            <button type="button" onClick={() => router.back()} className="text-blue-600 hover:text-blue-800 mb-4">← 戻る</button>
            <h1 className="text-3xl font-bold text-gray-900">保有車両編集</h1>
            <p className="text-gray-600 mt-2">{vehicle.managementId} - {vehicleName}を編集します</p>
          </header>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
            <OwnedVehicleFormFields form={form} products={products} imageUrls={imageUrls} onImageUrlsChange={setImageUrls} vehicleId={id} />
            <div className="flex justify-end space-x-4">
              <button type="button" onClick={() => router.back()} className="px-6 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50">キャンセル</button>
              <button type="submit" disabled={isSubmitting} className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed">{isSubmitting ? '更新中...' : '保有車両を更新'}</button>
            </div>
          </form>
        </div>
      </div>
    </AuthGuard>
  )
}

async function readProductOptions(response: Response): Promise<VehicleProductOption[]> {
  if (!response.ok) return []
  return (await response.json()).products ?? []
}
