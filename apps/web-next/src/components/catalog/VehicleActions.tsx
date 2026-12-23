import { MAX_CONVERSION_COUNT } from '@/constants/conversion'
import { useState } from 'react'
import ConfirmModal from '@/components/ConfirmModal'

interface Props {
  canConvert: boolean
  hasVehicles: boolean
  selectMode: boolean
  setSelectMode: (value: boolean) => void
  selectedIds: Set<number>
  setSelectedIds: (value: Set<number>) => void
  refresh: () => void
}

export default function VehicleActions({
  canConvert, hasVehicles, selectMode, setSelectMode, selectedIds, setSelectedIds, refresh
}: Props) {
  const [showDeleteAllModal, setShowDeleteAllModal] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [showConvertModal, setShowConvertModal] = useState(false)
  const [isConverting, setIsConverting] = useState(false)
  const handleConvert = async () => {
    setIsConverting(true)
    try {
      const response = await fetch('/api/owned-vehicles/convert-to-products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ownedVehicleIds: Array.from(selectedIds) }),
      })
      const data = await response.json()
      if (!response.ok) {
        alert(`変換に失敗しました: ${data.error}`)
        return
      }
      const r = data.results
      const lines = [
        `${r.convertedVehicleCount}両を製品に紐付けました(製品を新規作成: ${r.createdProductCount}件、既存製品に紐付け: ${r.linkedExistingProductCount}件)`,
        ...(r.skipped.length > 0
          ? [`スキップ ${r.skipped.length}両:`, ...r.skipped.map((s: { ownedVehicleId: number; reason: string }) => `  ID ${s.ownedVehicleId}: ${s.reason}`)]
          : []),
      ]
      alert(lines.join('\n'))
      setShowConvertModal(false)
      exitSelectMode()
      refresh()
    } catch (error) {
      console.error('Convert error:', error)
      alert('変換中にエラーが発生しました')
    } finally {
      setIsConverting(false)
    }
  }

  const exitSelectMode = () => {
    setSelectMode(false)
    setSelectedIds(new Set())
  }

  const handleDeleteAll = async () => {
    setIsDeleting(true)
    try {
      const response = await fetch('/api/owned-vehicles/delete-all', {
        method: 'DELETE',
      })

      if (response.ok) {
        const data = await response.json()
        alert(`${data.deletedCount}両の保有車両と${data.deletedMaintenanceRecords}件の整備記録を削除しました`)
        exitSelectMode()
        setShowDeleteAllModal(false)
        refresh()
      } else {
        const error = await response.json()
        alert(`削除に失敗しました: ${error.error}`)
      }
    } catch (error) {
      console.error('Delete all error:', error)
      alert('削除中にエラーが発生しました')
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <>
      {!selectMode && canConvert && (
        <button
          onClick={() => setSelectMode(true)}
          className="bg-purple-600 text-white px-3 py-2 rounded text-sm hover:bg-purple-700 whitespace-nowrap"
        >
          独立車両を製品に変換
        </button>
      )}
      {selectMode && (
        <>
          <button
            onClick={() => setShowConvertModal(true)}
            disabled={selectedIds.size === 0}
            className="bg-purple-600 text-white px-3 py-2 rounded text-sm hover:bg-purple-700 whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
          >
            変換 ({selectedIds.size}両 / 上限{MAX_CONVERSION_COUNT}両)
          </button>
          <button
            onClick={exitSelectMode}
            className="border border-gray-300 px-3 py-2 rounded text-sm hover:bg-gray-100 whitespace-nowrap"
          >
            選択をやめる
          </button>
        </>
      )}
      {hasVehicles && (
        <button
          onClick={() => setShowDeleteAllModal(true)}
          className="bg-red-600 text-white px-3 py-2 rounded text-sm hover:bg-red-700 whitespace-nowrap"
        >
          全削除
        </button>
      )}
      {/* 独立車両の一括製品変換モーダル */}
      {showConvertModal && <ConfirmModal
        isOpen
        title="独立車両を製品に変換"
        message={
          <>
            <p className="text-gray-700">
              選択した{selectedIds.size}両を、メーカー・品番が同じもの同士で1つの製品にまとめます。
            </p>
            <p className="text-gray-700">
              同じメーカー・品番の製品が既にある場合は、その製品に紐付けます。メーカーまたは品番が未設定の車両はスキップされます。
            </p>
          </>
        }
        confirmText="変換"
        onConfirm={handleConvert}
        onCancel={() => setShowConvertModal(false)}
        confirmButtonText="変換実行"
        isProcessing={isConverting}
        processingText="変換中..."
        variant="info"
      />}

      {/* 全削除確認モーダル */}
      {showDeleteAllModal && <ConfirmModal
        isOpen
        title="全ての保有車両を削除"
        message={
          <>
            <p className="text-gray-700">
              この操作により、あなたの全ての保有車両（検索条件にかかわらず全件）と関連する整備記録が完全に削除されます。
            </p>
            <p className="text-red-600 font-semibold">
              この操作は取り消せません！
            </p>
          </>
        }
        confirmText="全削除"
        onConfirm={handleDeleteAll}
        onCancel={() => setShowDeleteAllModal(false)}
        confirmButtonText="削除実行"
        isProcessing={isDeleting}
        processingText="削除中..."
        variant="danger"
      />}
    </>
  )
}
