import { useEffect, useRef, useState } from 'react'
import { MAX_CONVERSION_COUNT } from '@/constants/conversion'
import type { IndependentConversionResult } from '../contracts'

type Operation = '変換' | '削除'

function conversionSummary(result: IndependentConversionResult) {
  const { convertedVehicleCount, createdProductCount, linkedExistingProductCount, skipped } = result
  const lines = [
    `${convertedVehicleCount}両を製品に紐付けました(製品を新規作成: ${createdProductCount}件、既存製品に紐付け: ${linkedExistingProductCount}件)`
  ]
  if (skipped.length) {
    lines.push(`スキップ ${skipped.length}両:`, ...skipped.map(item => `  ID ${item.ownedVehicleId}: ${item.reason}`))
  }
  return lines.join('\n')
}

async function submit(operation: Operation, selectedIds: Set<number>, signal: AbortSignal) {
  const response = operation === '変換'
    ? await fetch('/api/owned-vehicles/convert-to-products', {
        method: 'POST', signal, headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ownedVehicleIds: [...selectedIds] })
      })
    : await fetch('/api/owned-vehicles/delete-all', { method: 'DELETE', signal })
  const data = await response.json()
  if (!response.ok) return { ok: false, message: `${operation}に失敗しました: ${data.error}` }
  const message = operation === '変換'
    ? conversionSummary(data.results)
    : `${data.deletedCount}両の保有車両と${data.deletedMaintenanceRecords}件の整備記録を削除しました`
  return { ok: true, message }
}

export function useVehicleActions(refresh: () => void) {
  const [selectedIds, setSelectedIds] = useState(new Set<number>())
  const [selectMode, setSelectMode] = useState(false)
  const [operation, setOperation] = useState<Operation | null>(null)
  const [processing, setProcessing] = useState(false)
  const active = useRef<AbortController | null>(null)
  useEffect(() => () => active.current?.abort(), [])

  function toggleSelected(vehicleId: number) {
    setSelectedIds(prev => {
      const next = new Set(prev)
      if (next.has(vehicleId)) next.delete(vehicleId)
      else if (next.size < MAX_CONVERSION_COUNT) next.add(vehicleId)
      return next
    })
  }

  function exitSelectMode() {
    setSelectMode(false)
    setSelectedIds(new Set())
  }

  async function confirm() {
    if (!operation || active.current) return
    const controller = new AbortController()
    active.current = controller
    const { signal } = controller
    setProcessing(true)
    try {
      const result = await submit(operation, selectedIds, signal)
      if (signal.aborted) return
      alert(result.message)
      if (!result.ok) return
      setOperation(null)
      exitSelectMode()
      refresh()
    } catch (error) {
      if (signal.aborted) return
      console.error('Vehicle action failed:', error)
      alert(`${operation}中にエラーが発生しました`)
    } finally {
      active.current = null
      if (!signal.aborted) setProcessing(false)
    }
  }

  return {
    selectedIds, selectMode, toggleSelected, exitSelectMode, startSelection: () => setSelectMode(true),
    operation, setOperation, processing, confirm
  }
}
