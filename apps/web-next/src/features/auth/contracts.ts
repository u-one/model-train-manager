import { z } from 'zod'

export const registrationSchema = z.object({
  email: z.string().trim().email().max(320),
  password: z.string().min(8).max(128),
  name: z.string().trim().min(1).max(100)
}).strict()

export type Registration = z.infer<typeof registrationSchema>
