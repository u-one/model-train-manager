import { useFieldArray, type UseFormReturn } from 'react-hook-form'
import type { ProductFormData } from '@/lib/validations/product'

export default function RealVehicleFields({ form }: { form: UseFormReturn<ProductFormData> }) {
  const { fields, append, remove } = useFieldArray({ control: form.control, name: 'realVehicles' })
  return (
    <section className="bg-white p-6 rounded-lg shadow">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-semibold text-gray-900">実車情報</h2>
        <button type="button" onClick={() => append({ vehicleType: '', company: '', manufacturingYear: '', operationLine: '', notes: '' })} className="bg-green-600 text-white px-3 py-1 rounded text-sm hover:bg-green-700">実車情報追加</button>
      </div>
      {fields.length === 0 ? <p className="text-gray-500 text-center py-4">実車情報を追加してください</p> : (
        <div className="space-y-4">
          {fields.map((field, index) => (
            <fieldset key={field.id} className="border rounded-lg p-4">
              <legend className="sr-only">実車情報 {index + 1}</legend>
              <div className="flex justify-between items-center mb-3"><h3 className="font-medium">実車情報 {index + 1}</h3><button type="button" onClick={() => remove(index)} className="text-red-600 hover:text-red-800 text-sm">削除</button></div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <input aria-label={`実車情報 ${index + 1} 形式`} {...form.register(`realVehicles.${index}.vehicleType`)} placeholder="形式（例: 289-0）" className="border border-gray-300 rounded px-3 py-2" />
                <input aria-label={`実車情報 ${index + 1} 会社`} {...form.register(`realVehicles.${index}.company`)} placeholder="会社（例: JR西日本）" className="border border-gray-300 rounded px-3 py-2" />
                <input aria-label={`実車情報 ${index + 1} 製造年`} {...form.register(`realVehicles.${index}.manufacturingYear`)} placeholder="製造年" className="border border-gray-300 rounded px-3 py-2" />
                <input aria-label={`実車情報 ${index + 1} 運用路線`} {...form.register(`realVehicles.${index}.operationLine`)} placeholder="運用路線" className="border border-gray-300 rounded px-3 py-2" />
                <textarea aria-label={`実車情報 ${index + 1} 備考`} {...form.register(`realVehicles.${index}.notes`)} placeholder="備考" rows={2} className="md:col-span-2 border border-gray-300 rounded px-3 py-2" />
              </div>
            </fieldset>
          ))}
        </div>
      )}
    </section>
  )
}
