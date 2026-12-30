import { useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import type { OwnedVehicleFormData } from '@/lib/validations/owned-vehicle'
import { ownedVehicleFormToApiInput } from '@/lib/forms/owned-vehicle'
import { getApiErrorMessage } from '@/lib/forms/api-error'

export function useVehicleUpdate(id: string, imageUrls: string[]) {
  const router = useRouter()
  const active = useRef<AbortController | null>(null)
  useEffect(() => () => active.current?.abort(), [id])

  return async (data: OwnedVehicleFormData) => {
    active.current?.abort()
    const controller = new AbortController()
    active.current = controller
    const { signal } = controller
    try {
      const response = await fetch(`/api/owned-vehicles/${id}`, {
        method: 'PUT',
        signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(ownedVehicleFormToApiInput(data, imageUrls))
      })
      if (!response.ok) {
        const message = await getApiErrorMessage(response, '保有車両の更新に失敗しました')
        if (!signal.aborted) alert(message)
        return
      }
      if (!signal.aborted) router.push(`/owned-vehicles/${id}`)
    } catch (error) {
      if (signal.aborted) return
      console.error('Owned vehicle update failed:', error)
      alert('保有車両の更新に失敗しました')
    }
  }
}
