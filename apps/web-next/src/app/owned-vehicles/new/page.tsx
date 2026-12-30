'use client'

import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import AuthGuard from '@/components/AuthGuard'
import OwnedVehicleFormFields from '@/components/owned-vehicles/OwnedVehicleFormFields'
import { useVehicleForm, useVehicleCreate } from '@/features/owned-vehicles/ui'

export default function NewOwnedVehiclePage() {
  const { data: session } = useSession()
  return (
    <AuthGuard requireAuth>
      <NewVehicleForm key={session?.user?.email} />
    </AuthGuard>
  )
}

function NewVehicleForm() {
  const router = useRouter()
  const { form, loading, products, imageUrls, setImageUrls } = useVehicleForm()
  const { createdVehicleId, onSubmit, persistImageUrls } = useVehicleCreate(imageUrls)
  const { isSubmitting } = form.formState

  if (loading) return <div className="container mx-auto px-4 py-8"><div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600 mx-auto" /></div>

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-4xl mx-auto">
        <header className="mb-6">
          <button type="button" onClick={() => router.back()} className="text-blue-600 hover:text-blue-800 mb-4">← 戻る</button>
          <h1 className="text-3xl font-bold text-gray-900">保有車両追加</h1>
          <p className="text-gray-600 mt-2">新しい保有車両情報を登録します</p>
        </header>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
          <OwnedVehicleFormFields form={form} products={products} imageUrls={imageUrls} onImageUrlsChange={setImageUrls} onImageUrlsPersist={persistImageUrls} vehicleId={createdVehicleId?.toString()} allowProductCodeMatch />
          {createdVehicleId ? (
            <div className="flex justify-end"><button type="button" onClick={() => router.push(`/owned-vehicles/${createdVehicleId}`)} className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700">保有車両の詳細へ</button></div>
          ) : (
            <div className="flex justify-end space-x-4">
              <button type="button" onClick={() => router.back()} className="px-6 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50">キャンセル</button>
              <button type="submit" disabled={isSubmitting} className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed">{isSubmitting ? '作成中...' : '保有車両を作成'}</button>
            </div>
          )}
        </form>
      </div>
    </div>
  )
}
