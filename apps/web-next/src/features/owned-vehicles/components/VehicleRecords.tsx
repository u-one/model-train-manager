import { DetailSection, Field } from '@/components/shared/Detail'
import type { OwnedVehicleDetailApiOutput as Vehicle } from '@/lib/contracts/api'

const purchaseConditionLabels: Record<string, string> = {
  NEW: '新品',
  USED: '中古'
}

export function VehiclePurchase({ vehicle }: { vehicle: Vehicle }) {
  const { purchaseDate, purchaseCondition, purchasePriceIncludingTax, purchaseStore } = vehicle
  return (
    <DetailSection title="購入情報">
      <div className="grid grid-cols-2 gap-4">
        <Field label="購入日">{purchaseDate && new Date(purchaseDate).toLocaleDateString('ja-JP')}</Field>
        <Field label="購入時状態">{purchaseCondition && purchaseConditionLabels[purchaseCondition]}</Field>
        <Field label="購入価格">{purchasePriceIncludingTax !== null ? `¥${purchasePriceIncludingTax.toLocaleString()}` : null}</Field>
        <Field label="購入店">{purchaseStore}</Field>
      </div>
    </DetailSection>
  )
}

export function VehicleNotes({ vehicle }: { vehicle: Vehicle }) {
  if (!vehicle.notes && !vehicle.maintenanceNotes) return null
  return (
    <DetailSection title="メモ">
      {vehicle.notes && (
        <div className="mb-4">
          <h3 className="font-medium text-gray-900 mb-2">一般メモ:</h3>
          <p className="text-gray-700 whitespace-pre-wrap">{vehicle.notes}</p>
        </div>
      )}
      {vehicle.maintenanceNotes && (
        <div>
          <h3 className="font-medium text-gray-900 mb-2">整備メモ:</h3>
          <p className="text-gray-700 whitespace-pre-wrap">{vehicle.maintenanceNotes}</p>
        </div>
      )}
    </DetailSection>
  )
}
