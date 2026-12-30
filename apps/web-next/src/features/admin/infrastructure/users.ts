import { prisma } from '@/lib/prisma'

export function listUsers() {
  return prisma.user.findMany({
    select: {
      id: true, name: true, email: true, image: true, emailVerified: true,
      createdAt: true, updatedAt: true, _count: { select: { ownedVehicles: true } }
    },
    orderBy: { createdAt: 'desc' }
  })
}
