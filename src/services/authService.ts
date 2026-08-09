import { z } from 'zod'

export const signupBodySchema = z.object({
  name: z.string().trim().min(1),
  email: z.string(),
  password: z.string(),
})

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase()
}
