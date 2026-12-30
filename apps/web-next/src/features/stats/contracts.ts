export interface PublicStats {
  totalProducts: number
  recentProducts: Array<{
    id: number
    name: string
    brand: string
    productCode: string | null
    type: string
    createdAt: string
    productTags: Array<{
      tag: {
        id: number
        name: string
        category: string
      }
    }>
  }>
  popularTags: Array<{
    id: number
    name: string
    category: string
    _count: {
      productTags: number
    }
  }>
}

export interface UserStats {
  totalOwnedVehicles: number
  ownedVehiclesByStatus: Array<{
    currentStatus: string
    _count: number
  }>
  recentOwnedVehicles: Array<{
    id: number
    managementId: string
    currentStatus: string
    product?: {
      id: number
      name: string
      brand: string
      productCode: string | null
    }
    independentVehicle?: {
      name: string
      brand: string | null
    }
  }>
  recentActivity: number
}
