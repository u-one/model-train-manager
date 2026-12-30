import { useEffect, useState } from 'react'
import { PRODUCT_TYPE_VALUES } from '@/constants/productTypes'
import { useProductForm } from './useProductForm'

function positiveId(raw: string | null) {
  const id = Number(raw)
  return Number.isInteger(id) && id > 0 ? id : undefined
}

export function useNewProductForm(searchParams: Pick<URLSearchParams, 'get'>) {
  const fromIndependentId = positiveId(searchParams.get('fromIndependent'))
  const parentSetId = positiveId(searchParams.get('parentSetId'))
  const [autoLink, setAutoLink] = useState(true)
  const state = useProductForm({
    linkOwnedVehicleId: autoLink ? fromIndependentId : undefined,
    setProductIds: parentSetId ? [parentSetId] : undefined
  })
  const { setValue, getFieldState } = state.form

  useEffect(() => {
    const type = searchParams.get('type')
    const parentCode = searchParams.get('parentCode')
    const brand = searchParams.get('brand')
    const productType = PRODUCT_TYPE_VALUES.find(value => value === type)
    if (productType) setValue('type', productType)
    if (parentCode) setValue('parentCode', parentCode)
    if (brand) setValue('brand', brand)
  }, [searchParams, setValue])

  useEffect(() => {
    if (!fromIndependentId) return
    const controller = new AbortController()
    const { signal } = controller
    void fetch(`/api/owned-vehicles/${fromIndependentId}`, { signal })
      .then(response => response.ok ? response.json() : null)
      .then(vehicle => {
        const source = vehicle?.independentVehicle
        if (signal.aborted || !source) return
        for (const field of ['brand', 'productCode', 'name', 'description'] as const) {
          if (source[field] && !getFieldState(field).isDirty) setValue(field, source[field])
        }
      })
      .catch(error => {
        if (!signal.aborted) console.error('Failed to fetch independent vehicle:', error)
      })
    return () => controller.abort()
  }, [fromIndependentId, getFieldState, setValue])

  return { ...state, fromIndependentId, autoLink, setAutoLink }
}
