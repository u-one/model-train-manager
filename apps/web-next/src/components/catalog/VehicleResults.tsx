import { MAX_CONVERSION_COUNT } from '@/constants/conversion'
import { useRouter } from 'next/navigation'
import OwnedVehicleCard from '@/components/OwnedVehicleCard'
import OwnedVehicleListItem from '@/components/OwnedVehicleListItem'
import ItemsContainer from '@/components/ItemsContainer'
import type { OwnedVehicleApiOutput } from '@/lib/contracts/api'
import type { ViewMode } from '@/hooks/useViewMode'

interface Props {
  vehicles: OwnedVehicleApiOutput[]
  viewMode: ViewMode
  selectMode: boolean
  selectedIds: Set<number>
  toggleSelected: (id: number) => void
}

export default function VehicleResults({ vehicles, viewMode, selectMode, selectedIds, toggleSelected }: Props) {
  const router = useRouter()
  const withSelectCheckbox = (vehicle: OwnedVehicleApiOutput, content: React.ReactNode) => {
    if (!selectMode) return content
    if (!vehicle.independentVehicle) return <div className="pl-8">{content}</div>
    return (
      <div className="flex items-center gap-3">
        <input
          type="checkbox"
          aria-label="製品への変換対象に選択"
          checked={selectedIds.has(vehicle.id)}
          disabled={!selectedIds.has(vehicle.id) && selectedIds.size >= MAX_CONVERSION_COUNT}
          onChange={() => toggleSelected(vehicle.id)}
          className="h-5 w-5 shrink-0 cursor-pointer"
        />
        <div className="min-w-0 flex-1">{content}</div>
      </div>
    )
  }

  const handleVehicleClick = (vehicleId: number) => {
    router.push(`/owned-vehicles/${vehicleId}`)
  }

  return (
    <ItemsContainer
      items={vehicles}
      viewMode={viewMode}
      renderGridItem={(vehicle) => withSelectCheckbox(vehicle,
        <OwnedVehicleCard
          vehicle={vehicle}
          onClick={() => handleVehicleClick(vehicle.id)}
        />
      )}
      renderListItem={(vehicle) => withSelectCheckbox(vehicle,
        <OwnedVehicleListItem
          vehicle={vehicle}
          onClick={() => handleVehicleClick(vehicle.id)}
        />
      )}
      emptyState={
        <div className="text-center py-12">
          <div className="mb-4">
            <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
            </svg>
          </div>
          <h3 className="mt-2 text-sm font-medium text-gray-900">保有車両がありません</h3>
          <p className="mt-1 text-sm text-gray-500">最初の車両を追加してください</p>
          <div className="mt-6">
            <button
              onClick={() => router.push('/owned-vehicles/new')}
              className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700"
            >
              車両追加
            </button>
          </div>
        </div>
      }
    />
  )
}
