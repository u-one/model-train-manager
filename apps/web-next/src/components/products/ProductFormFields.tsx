'use client'

import type { UseFormReturn } from 'react-hook-form'
import ProductBasics from './ProductBasics'
import RealVehicleFields from './RealVehicleFields'
import ImageUploader from '@/components/ImageUploader'
import ProductFormTagSelector from '@/components/ProductFormTagSelector'
import type { ProductFormData } from '@/lib/validations/product'

interface ProductFormFieldsProps {
  form: UseFormReturn<ProductFormData>
  imageUrls: string[]
  onImageUrlsChange: (update: (current: string[]) => string[]) => void
  productId?: string | null
  selectedTags: number[]
  onTagsChange: (tagIds: number[]) => void
}

export default function ProductFormFields({
  form,
  imageUrls,
  onImageUrlsChange,
  productId,
  selectedTags,
  onTagsChange
}: ProductFormFieldsProps) {
  const isSetSingle = form.watch('type') === 'SET_SINGLE'

  return (
    <>
      <ProductBasics form={form} isSetSingle={isSetSingle} />

      <section className="bg-white p-6 rounded-lg shadow">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">価格情報</h2>
        {isSetSingle && <p className="text-sm text-orange-600 mb-3">ℹ️ セット単品の価格は親セットに含まれるため、入力不要です</p>}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {(['priceExcludingTax', 'priceIncludingTax'] as const).map((field, index) => (
            <div key={field}>
              <label className="block text-sm font-medium text-gray-900 mb-1" htmlFor={field}>{index === 0 ? '税抜価格（円）' : '税込価格（円）'}</label>
              <input id={field} type="number" {...form.register(field, { valueAsNumber: true })} className={`w-full border border-gray-300 rounded-md px-3 py-2 ${isSetSingle ? 'bg-gray-100 text-gray-500 cursor-not-allowed' : 'text-gray-900'}`} placeholder={isSetSingle ? '親セット価格に含まれます' : index === 0 ? '例: 15000' : '例: 16500'} min="0" step="1" disabled={isSetSingle} />
            </div>
          ))}
        </div>
      </section>

      <section className="bg-white p-6 rounded-lg shadow">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">商品情報</h2>
        <label className="block text-sm font-medium text-gray-900 mb-1" htmlFor="product-description">説明</label>
        <textarea id="product-description" {...form.register('description')} rows={4} className="w-full border border-gray-300 rounded-md px-3 py-2 text-gray-900" placeholder="製品の詳細説明を入力してください" />
        <div className="mt-4">
          <label className="block text-sm font-medium text-gray-900 mb-2">製品画像</label>
          {productId ? (
            <ImageUploader entityType="product" entityId={productId} currentImages={imageUrls} onUploadComplete={urls => onImageUrlsChange(current => [...new Set([...current, ...urls])])} onDelete={url => onImageUrlsChange(current => current.filter(item => item !== url))} />
          ) : <p className="text-sm text-gray-500">ℹ️ 製品を作成後に画像をアップロードできます</p>}
        </div>
      </section>

      <RealVehicleFields form={form} />

      <section className="bg-white p-6 rounded-lg shadow">
        <ProductFormTagSelector selectedTags={selectedTags} onTagsChange={onTagsChange} />
      </section>
    </>
  )
}
