import 'server-only'
import bcrypt from 'bcryptjs'
import { ApiError } from '@/lib/server/api-errors'
import type { Registration } from './contracts'
import { emailExists, createUser } from './infrastructure/users'

export async function registerUser({ email, password, name }: Registration) {
  if (await emailExists(email)) {
    throw new ApiError('このメールアドレスは既に使用されています', 409, 'CONFLICT')
  }
  return createUser(email, name, await bcrypt.hash(password, 12))
}
