'use client'

import { Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { DetailLoading } from '@/components/shared/Detail'
import ProductFormFields from '@/components/products/ProductFormFields'
import { useNewProductForm } from '@/features/products/ui'

function NewProductForm({ search }: { search: ReturnType<typeof useSearchParams> }) {
  const router = useRouter()
  const {
    form, onSubmit, isSubmitting, selectedTags, setSelectedTags,
    imageUrls, setImageUrls, fromIndependentId, autoLink, setAutoLink
  } = useNewProductForm(search)

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-4xl mx-auto">
        <header className="mb-6">
          <button type="button" onClick={() => router.back()} className="text-blue-600 hover:text-blue-800 mb-4">← 戻る</button>
          <h1 className="text-3xl font-bold text-gray-900">製品追加</h1>
          <p className="text-gray-600 mt-2">新しい製品情報を登録します</p>
        </header>
        {fromIndependentId && (
          <div className="bg-blue-50 border-l-4 border-blue-400 p-4 mb-6">
            <h2 className="text-sm font-medium text-blue-800">独立車両から製品情報を作成</h2>
            <p className="mt-2 text-sm text-blue-700">車両情報をフォームに自動入力しました。必要に応じて編集してください。</p>
          </div>
        )}
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
          <ProductFormFields
            form={form}
            imageUrls={imageUrls}
            onImageUrlsChange={setImageUrls}
            productId={null}
            selectedTags={selectedTags}
            onTagsChange={setSelectedTags}
          />
          {fromIndependentId && (
            <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
              <label className="flex items-center space-x-2 cursor-pointer">
                <input type="checkbox" checked={autoLink} onChange={event => setAutoLink(event.target.checked)} className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500" />
                <span className="text-sm text-gray-900">作成後、この保有車両と自動リンク</span>
              </label>
              <p className="text-xs text-gray-600 mt-2 ml-6">製品と保有車両の紐付けも同じ保存処理で行います。</p>
            </div>
          )}
          <div className="flex justify-end space-x-4">
            <button type="button" onClick={() => router.back()} className="px-6 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50">キャンセル</button>
            <button type="submit" disabled={isSubmitting} className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed">{isSubmitting ? '作成中...' : '製品を作成'}</button>
          </div>
        </form>
      </div>
    </div>
  )
}

function ProductFormBySource() {
  const search = useSearchParams()
  const { data: session, status } = useSession()
  if (status === 'loading') return <DetailLoading />
  return <NewProductForm key={`${session?.user.id ?? session?.user.email ?? status}:${search.toString()}`} search={search} />
}

export default function NewProductPage() {
  return <Suspense fallback={<div className="container mx-auto px-4 py-8">読み込み中...</div>}><ProductFormBySource /></Suspense>
}
