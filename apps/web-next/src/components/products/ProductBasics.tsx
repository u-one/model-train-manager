import type { UseFormReturn } from 'react-hook-form'
import type { ProductFormData } from '@/lib/validations/product'

const brands = ['KATO', 'TOMIX', 'マイクロエース', 'グリーンマックス', 'その他']

export default function ProductBasics({ form, isSetSingle }: { form: UseFormReturn<ProductFormData>, isSetSingle: boolean }) {
  return (
    <section className="bg-white p-6 rounded-lg shadow">
      <h2 className="text-xl font-semibold text-gray-900 mb-4">基本情報</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-900 mb-1" htmlFor="product-brand">メーカー *</label>
          <select id="product-brand" {...form.register('brand')} className="w-full border border-gray-300 rounded-md px-3 py-2 text-gray-900">
            <option value="">選択してください</option>
            {brands.map(brand => <option key={brand} value={brand}>{brand}</option>)}
          </select>
          {form.formState.errors.brand && <p className="text-red-500 text-sm mt-1">{form.formState.errors.brand.message}</p>}
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-900 mb-1" htmlFor="product-code">品番</label>
          <input id="product-code" {...form.register('productCode')} className="w-full border border-gray-300 rounded-md px-3 py-2 text-gray-900" placeholder="例: 10-1234" />
        </div>
        {isSetSingle && (
          <div>
            <label className="block text-sm font-medium text-gray-900 mb-1" htmlFor="parent-code">親セット品番</label>
            <input id="parent-code" {...form.register('parentCode')} className="w-full border border-gray-300 rounded-md px-3 py-2 text-gray-900" placeholder="例: 10-1000（セット品番）" />
            <p className="text-sm text-gray-600 mt-1">構成先のセット品番です。複数セットに所属させる場合はAPIからセットIDを指定できます。</p>
          </div>
        )}
        <div className={isSetSingle ? 'md:col-span-1' : 'md:col-span-2'}>
          <label className="block text-sm font-medium text-gray-900 mb-1" htmlFor="product-name">製品名 *</label>
          <input id="product-name" {...form.register('name')} className="w-full border border-gray-300 rounded-md px-3 py-2 text-gray-900" placeholder="例: JR 289系電車（こうのとり）基本セット" />
          {form.formState.errors.name && <p className="text-red-500 text-sm mt-1">{form.formState.errors.name.message}</p>}
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-900 mb-1" htmlFor="product-type">タイプ *</label>
          <select id="product-type" {...form.register('type')} className="w-full border border-gray-300 rounded-md px-3 py-2 text-gray-900">
            <option value="SINGLE">単品</option><option value="SET">セット</option><option value="SET_SINGLE">セット単品</option>
          </select>
          {form.formState.errors.type && <p className="text-red-500 text-sm mt-1">{form.formState.errors.type.message}</p>}
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-900 mb-1" htmlFor="release-year">発売年</label>
          <input id="release-year" type="number" {...form.register('releaseYear', { valueAsNumber: true })} className="w-full border border-gray-300 rounded-md px-3 py-2 text-gray-900" placeholder="例: 2024" min="1900" max="2030" step="1" />
        </div>
      </div>
    </section>
  )
}
