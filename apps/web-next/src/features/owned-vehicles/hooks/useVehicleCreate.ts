import { useEffect, useRef, useState } from 'react'
import type { OwnedVehicleFormData } from '@/lib/validations/owned-vehicle'
import { ownedVehicleFormToApiInput } from '@/lib/forms/owned-vehicle'
import { getApiErrorMessage } from '@/lib/forms/api-error'

export function useVehicleCreate(imageUrls: string[]) {
  const [createdVehicleId, setCreatedVehicleId] = useState<number | null>(null)
  const active = useRef<AbortController | null>(null)
  useEffect(() => () => active.current?.abort(), [])

  async function onSubmit(data: OwnedVehicleFormData) {
    if (active.current || createdVehicleId) return
    const controller = new AbortController()
    active.current = controller
    const { signal } = controller
    try {
      const response = await fetch('/api/owned-vehicles', {
        method: 'POST',
        signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(ownedVehicleFormToApiInput(data, imageUrls))
      })
      if (!response.ok) {
        const message = await getApiErrorMessage(response, '保有車両の作成に失敗しました')
        if (!signal.aborted) alert(message)
        return
      }
      const vehicle = await response.json()
      if (!signal.aborted) setCreatedVehicleId(vehicle.id)
    } catch (error) {
      if (signal.aborted) return
      console.error('Owned vehicle create failed:', error)
      alert('保有車両の作成に失敗しました')
    } finally {
      active.current = null
    }
  }

  async function persistImageUrls(nextImageUrls: string[]) {
    if (!createdVehicleId) return
    const response = await fetch(`/api/owned-vehicles/${createdVehicleId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ imageUrls: nextImageUrls })
    })
    if (!response.ok) throw new Error(await getApiErrorMessage(response, '画像情報の保存に失敗しました'))
  }

  return { createdVehicleId, onSubmit, persistImageUrls }
}
