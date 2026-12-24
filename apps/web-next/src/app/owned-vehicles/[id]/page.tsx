'use client'

import { use } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import AuthGuard from '@/components/AuthGuard'
import { Detail, DetailActions, DetailImages, DetailSection, Field } from '@/components/shared/Detail'
import { statusLabels, conditionLabels } from '@/constants/vehicle'
import type { OwnedVehicleDetailApiOutput } from '@/lib/contracts/api'
import MaintenanceSection from '@/components/maintenance/MaintenanceSection'

const purchaseConditionLabels: Record<string, string> = {
  NEW: '新品',
  USED: '中古'
}

type Vehicle = OwnedVehicleDetailApiOutput
const loadVehicle = (response: Response): Promise<Vehicle> => response.json()

export default function OwnedVehicleDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const { data: session } = useSession()
  const path = '/owned-vehicles/' + id
  return (
    <AuthGuard>
      <Detail key={`${path}:${session?.user.id}`} path={path} list="/owned-vehicles" load={loadVehicle}>
        {vehicle => (
          <>
            <VehicleHeader vehicle={vehicle} />
            {vehicle.independentVehicle && <IndependentNotice info={vehicle.independentVehicle} />}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-1"><DetailImages images={vehicle.imageUrls} /></div>
              <div className="lg:col-span-2 space-y-6">
                <VehicleInfo vehicle={vehicle} />
                <Components vehicles={vehicle.componentOwnedVehicles} />
                <Purchase vehicle={vehicle} />
                <Notes vehicle={vehicle} />
                <MaintenanceSection vehicleId={vehicle.id} initialRecords={vehicle.maintenanceRecords} />
              </div>
            </div>
          </>
        )}
      </Detail>
    </AuthGuard>
  )
}

function VehicleHeader({ vehicle }: { vehicle: Vehicle }) {
  const router = useRouter()
  const vehicleName = vehicle.product?.name || vehicle.independentVehicle?.name || '名称未設定'
  const confirmation = `保有車両「${vehicle.managementId}」を削除してもよろしいですか？\n\nこの操作は取り消せません。整備記録も一緒に削除されます。`
  return (
    <div className="mb-6">
      <button
        onClick={() => router.back()}
        className="text-blue-600 hover:text-blue-800 mb-4"
      >
        ← 戻る
      </button>

      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">{vehicle.managementId}</h1>
          <p className="text-lg text-gray-600 mt-1">{vehicleName}</p>
          {vehicle.independentVehicle && (
            <p className="text-sm text-orange-600 mt-1">⚠️ 独立記録車両（製品情報なし）</p>
          )}
        </div>
        <DetailActions path={`/owned-vehicles/${vehicle.id}`} list="/owned-vehicles" confirmation={confirmation}>
          {vehicle.independentVehicle && (
            <button
              onClick={() => router.push(`/products/new?fromIndependent=${vehicle.id}`)}
              className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700 flex items-center space-x-2"
            >
              <span>この情報で製品を作成</span>
            </button>
          )}
        </DetailActions>
      </div>
    </div>
  )
}

function IndependentNotice({ info }: { info: NonNullable<Vehicle['independentVehicle']> }) {
  return (
    <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 mb-6">
      <div className="flex">
        <div className="flex-shrink-0">
          <svg className="h-5 w-5 text-yellow-400" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
        </div>
        <div className="ml-3">
          <h3 className="text-sm font-medium text-yellow-800">この車両は独立記録されています</h3>
          <div className="mt-2 text-sm text-yellow-700">
            <p>CSVインポート時に製品情報が見つからなかったため、独立車両として登録されています。</p>
            <p className="mt-1">「この情報で製品を作成」ボタンから製品情報を作成すると、他のユーザーとも製品情報を共有できます。</p>
          </div>
          {info.description && (
            <div className="mt-2">
              <p className="text-xs text-yellow-600">{info.description}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function VehicleInfo({ vehicle }: { vehicle: Vehicle }) {
  const { product, independentVehicle, currentStatus, storageCondition } = vehicle
  const source = product ?? independentVehicle
  return (
    <DetailSection title={independentVehicle ? '車両情報（独立記録）' : '基本情報'}>
      <div className="grid grid-cols-2 gap-4">
        {vehicle.product && (
          <div className="col-span-2">
            <span className="text-gray-600">製品情報:</span>
            <Link
              href={`/products/${vehicle.product.id}`}
              className="ml-2 text-blue-600 hover:text-blue-800 font-medium underline"
            >
              製品ページを表示 →
            </Link>
          </div>
        )}
        <Field label="ブランド">{source?.brand || '不明'}</Field>
        <Field label="品番">{source?.productCode}</Field>
        <Field label="形式">{independentVehicle?.vehicleType}</Field>
        <Field label="現在の状態">{statusLabels[currentStatus] || currentStatus}</Field>
        <Field label="保管状態">{conditionLabels[storageCondition] || storageCondition}</Field>
      </div>
    </DetailSection>
  )
}

function Components({ vehicles }: { vehicles: Vehicle['componentOwnedVehicles'] }) {
  if (!vehicles?.length) return null
  return (
    <DetailSection title="セット構成車両">
      <div className="text-sm text-gray-600 mb-4">
        このセットに含まれる {vehicles.length} 両の車両
      </div>
      <div className="space-y-3">
        {vehicles.map((componentVehicle) => (
          <Link
            key={componentVehicle.id}
            href={`/owned-vehicles/${componentVehicle.id}`}
            className="block border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition-colors"
          >
            <div className="flex justify-between items-start">
              <div className="flex-1">
                <h3 className="font-medium text-gray-900">{componentVehicle.product?.name ?? '不明な構成車両'}</h3>
                <p className="text-sm text-gray-600 mt-1">
                  {componentVehicle.product?.brand ?? ''}
                </p>
              </div>
              <div className="text-sm text-gray-500">
                管理ID: {componentVehicle.managementId || '未設定'}
              </div>
            </div>
          </Link>
        ))}
      </div>
    </DetailSection>
  )
}

function Purchase({ vehicle }: { vehicle: Vehicle }) {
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

function Notes({ vehicle }: { vehicle: Vehicle }) {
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
