import { z } from 'zod'

export const signupBodySchema = z.object({
  name: z.string(),
  email: z.string(),
  password: z.string(),
})

export function normalizeEmail(email: string): string {
  return email
}
