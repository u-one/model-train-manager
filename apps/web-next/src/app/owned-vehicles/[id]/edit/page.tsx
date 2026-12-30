'use client'

import { use } from 'react'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import AuthGuard from '@/components/AuthGuard'
import OwnedVehicleFormFields from '@/components/owned-vehicles/OwnedVehicleFormFields'
import { useVehicleForm, vehicleIdentity, useVehicleUpdate } from '@/features/owned-vehicles/ui'

export default function EditOwnedVehiclePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const { data: session } = useSession()
  return (
    <AuthGuard requireAuth>
      <VehicleEditor key={JSON.stringify([id, session?.user?.email])} id={id} />
    </AuthGuard>
  )
}

function VehicleEditor({ id }: { id: string }) {
  const router = useRouter()
  const { form, vehicle, loading, products, imageUrls, setImageUrls } = useVehicleForm(id)
  const onSubmit = useVehicleUpdate(id, imageUrls)
  const { isSubmitting } = form.formState

  if (loading) return <div className="container mx-auto px-4 py-8"><div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600 mx-auto" /></div>
  if (!vehicle) return null
  const { vehicleName } = vehicleIdentity(vehicle)

  return (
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
  )
}
