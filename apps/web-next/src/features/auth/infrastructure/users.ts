import { prisma } from '@/lib/prisma'

export async function emailExists(email: string) {
  return Boolean(await prisma.user.findUnique({ where: { email }, select: { id: true } }))
}

export function createUser(email: string, name: string, passwordHash: string) {
  return prisma.user.create({
    data: { email, name, password: passwordHash },
    select: { id: true, email: true, name: true, createdAt: true }
  })
}
