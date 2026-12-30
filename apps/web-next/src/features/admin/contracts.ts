export interface AdminStatsApiOutput {
  totalProducts: number
  totalOwnedVehicles: number
  totalUsers: number
  recentImports: number
  activeUsers: number
  totalTags: number
  taggedProducts: number
}

export interface AdminUsersApiOutput {
  users: Array<{
    id: number
    name: string
    email: string
    emailVerified: string | null
    image: string | null
    createdAt: string
    updatedAt: string
    _count: { ownedVehicles: number }
  }>
}
