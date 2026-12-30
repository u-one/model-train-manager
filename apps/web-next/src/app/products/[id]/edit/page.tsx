'use client'

import { use } from 'react'
import { useRouter } from 'next/navigation'
import { useEditProductForm } from '@/features/products/ui'
import { useSession } from 'next-auth/react'
import { DetailLoading } from '@/components/shared/Detail'
import ProductFormFields from '@/components/products/ProductFormFields'

export default function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const { data: session, status } = useSession()
  if (status === 'loading') return <DetailLoading />
  return <EditProductForm key={`${session?.user.id ?? session?.user.email ?? status}:${id}`} id={id} />
}

function EditProductForm({ id }: { id: string }) {
  const router = useRouter()
  const {
    form, onSubmit, isSubmitting, selectedTags, setSelectedTags, imageUrls, setImageUrls,
    loading, product
  } = useEditProductForm(id)

  if (loading) return <DetailLoading />
  if (!product) return null

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-4xl mx-auto">
        <header className="mb-6">
          <button type="button" onClick={() => router.back()} className="text-blue-600 hover:text-blue-800 mb-4">← 戻る</button>
          <h1 className="text-3xl font-bold text-gray-900">製品編集</h1>
          <p className="text-gray-600 mt-2">{product.name}を編集します</p>
        </header>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
          <ProductFormFields form={form} imageUrls={imageUrls} onImageUrlsChange={setImageUrls} productId={id} selectedTags={selectedTags} onTagsChange={setSelectedTags} />
          <div className="flex justify-end space-x-4">
            <button type="button" onClick={() => router.back()} className="px-6 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50">キャンセル</button>
            <button type="submit" disabled={isSubmitting} className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed">{isSubmitting ? '更新中...' : '製品を更新'}</button>
          </div>
        </form>
      </div>
    </div>
  )
}
