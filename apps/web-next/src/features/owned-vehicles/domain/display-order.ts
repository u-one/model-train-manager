const displayKeys = ['name', 'productCode', 'category'] as const
export const sortKeys = ['purchaseDate', 'managementId', 'createdAt', ...displayKeys] as const
type SortKey = typeof sortKeys[number]
type DisplaySort = typeof displayKeys[number]

export function isDisplaySort(key: SortKey): key is DisplaySort {
  return displayKeys.some(value => value === key)
}

type VehicleRow = {
  id: number
  product: { name: string; brand: string; productCode: string | null; type: string } | null
  independentVehicle: { name: string; brand: string | null; productCode: string | null; vehicleType: string | null } | null
}

export function sortOwnedVehicleRows<T extends VehicleRow>(
  rows: T[], sortBy: SortKey, sortOrder: 'asc' | 'desc'
): T[] {
  if (!isDisplaySort(sortBy)) return rows
  const collator = new Intl.Collator('ja', { numeric: true, sensitivity: 'base' })
  const direction = sortOrder === 'asc' ? 1 : -1
  const name = (row: T) => row.product?.name ?? row.independentVehicle?.name ?? ''
  const brand = (row: T) => row.product?.brand ?? row.independentVehicle?.brand ?? ''
  const code = (row: T) => row.product?.productCode ?? row.independentVehicle?.productCode ?? ''
  const category = (row: T) => row.product?.type ?? row.independentVehicle?.vehicleType ?? ''
  const compareCode = (a: T, b: T) =>
    collator.compare(brand(a), brand(b)) || collator.compare(code(a), code(b))
  const compare = {
    name: (a: T, b: T) => collator.compare(name(a), name(b)),
    productCode: compareCode,
    category: (a: T, b: T) => collator.compare(category(a), category(b)) || compareCode(a, b)
  }[sortBy]
  return [...rows].sort((a, b) => direction * compare(a, b) || a.id - b.id)
}
