import { useState } from 'react'
import ConfirmModal from '@/components/ConfirmModal'

const targets = {
  products: { label: '製品', field: 'productIds', warning: '全製品、全ユーザーの保有車両と整備記録' },
  'owned-vehicles': { label: '保有車両', field: 'ownedVehicleIds', warning: '全ユーザーの保有車両と整備記録' }
}

interface Props {
  target: keyof typeof targets
  scope: 'selected' | 'all'
  selectedIds: ReadonlySet<number>
  onClose: () => void
  refresh: () => void
}

export default function AdminDeleteDialog({ target, scope, selectedIds, onClose, refresh }: Props) {
  const [deleting, setDeleting] = useState(false)
  const { label, field, warning } = targets[target]
  const all = scope === 'all'
  if (!all && selectedIds.size === 0) return null

  async function execute() {
    setDeleting(true)
    try {
      const response = await fetch(`/api/admin/${target}${all ? '/delete-all' : ''}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: all ? undefined : JSON.stringify({ [field]: Array.from(selectedIds) })
      })
      const result = await response.json()
      if (!response.ok) {
        alert(`削除エラー: ${result.error}\n${result.details || ''}`)
        return
      }
      alert(`${result.deletedCount}件の${label}を削除しました`)
      refresh()
    } catch {
      alert('削除処理でエラーが発生しました')
    } finally {
      onClose()
    }
  }

  if (all) {
    return <ConfirmModal isOpen title={label + 'の全削除'}
      message={warning + 'をすべて削除します。この操作は取り消せません。'}
      confirmText="全削除" confirmButtonText="全削除実行" processingText="削除中..."
      onConfirm={execute} onCancel={onClose} isProcessing={deleting} />
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div role="dialog" aria-modal="true" aria-labelledby="delete-title"
        className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
        <h3 id="delete-title" className="text-lg font-semibold text-gray-900">{label}削除の確認</h3>
        <p className="my-6 text-gray-700">
          選択した{selectedIds.size}件の{label}を削除します。
          {target === 'owned-vehicles' && '関連する整備記録も削除されます。'}
          <strong className="block text-red-600">この操作は取り消せません。</strong>
        </p>
        <div className="flex gap-3">
          <button disabled={deleting} onClick={execute} className="flex-1 bg-red-600 text-white p-2 rounded">
            {deleting ? '削除中...' : '削除実行'}
          </button>
          <button disabled={deleting} onClick={onClose} className="flex-1 bg-gray-300 text-gray-900 p-2 rounded">
            キャンセル
          </button>
        </div>
      </div>
    </div>
  )
}
