import { useState } from 'react'
import type { OwnedVehicleDetailApiOutput } from '@/lib/contracts/api'

type Records = OwnedVehicleDetailApiOutput['maintenanceRecords']

function todayString() {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

export default function MaintenanceSection({ vehicleId, initialRecords }: {
  vehicleId: number
  initialRecords: Records
}) {
  const [records, setRecords] = useState(initialRecords)
  const [maintenanceDate, setMaintenanceDate] = useState(todayString)
  const [maintenanceContent, setMaintenanceContent] = useState('')
  const [isAddingRecord, setIsAddingRecord] = useState(false)
  const [recordError, setRecordError] = useState<string | null>(null)

  const handleAddRecord = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!maintenanceContent.trim()) return
    setIsAddingRecord(true)
    setRecordError(null)
    try {
      const response = await fetch(`/api/owned-vehicles/${vehicleId}/maintenance`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ maintenanceDate, content: maintenanceContent })
      })
      if (!response.ok) {
        const data = await response.json().catch(() => null)
        setRecordError(data?.error ?? '整備記録を追加できませんでした')
        return
      }
      const record: Records[number] = await response.json()
      setRecords(previous => [record, ...previous].sort((a, b) =>
        b.maintenanceDate.localeCompare(a.maintenanceDate) || b.id - a.id
      ))
      setMaintenanceContent('')
    } catch (error) {
      console.error('Failed to add maintenance record:', error)
      setRecordError('整備記録の追加中にエラーが発生しました')
    } finally {
      setIsAddingRecord(false)
    }
  }

  return (
    <div className="bg-white p-6 rounded-lg shadow">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-semibold text-gray-900">整備記録</h2>
      </div>

      <form onSubmit={handleAddRecord} className="mb-4 flex flex-col gap-2 sm:flex-row">
        <input
          type="date"
          value={maintenanceDate}
          onChange={(e) => setMaintenanceDate(e.target.value)}
          required
          aria-label="整備日"
          className="border border-gray-300 rounded-md px-3 py-2 text-gray-900"
        />
        <input
          type="text"
          value={maintenanceContent}
          onChange={(e) => setMaintenanceContent(e.target.value)}
          placeholder="整備内容（例: 注油・清掃）"
          maxLength={5000}
          aria-label="整備内容"
          className="flex-1 border border-gray-300 rounded-md px-3 py-2 text-gray-900"
        />
        <button
          type="submit"
          disabled={isAddingRecord || !maintenanceContent.trim()}
          className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700 disabled:opacity-50"
        >
          {isAddingRecord ? '追加中...' : '追加'}
        </button>
      </form>
      {recordError && <p className="mb-4 text-sm text-red-600">{recordError}</p>}

      <MaintenanceHistory records={records} />
    </div>
  )
}

function MaintenanceHistory({ records }: { records: Records }) {
  return (
    <>
      {records.length > 0 ? (
        <div className="space-y-4">
          {records.map((record) => (
            <div key={record.id} className="border-l-4 border-green-500 pl-4 py-2">
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <p className="font-medium text-gray-900">
                    {new Date(record.maintenanceDate).toLocaleDateString('ja-JP', { timeZone: 'UTC' })}
                  </p>
                  <p className="text-gray-700 mt-1">{record.content}</p>
                </div>
                <span className="text-xs text-gray-500">
                  {new Date(record.createdAt).toLocaleDateString('ja-JP')}
                </span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-gray-500">整備記録がありません</p>
      )}
    </>
  )
}
