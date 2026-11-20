import { z } from 'zod'

const envSchema = z.object({
  PORT: z.coerce.number().default(3000),
  DATABASE_URL: z.url(),
  BETTER_AUTH_SECRET: z.string().min(32),
  BETTER_AUTH_URL: z.url(),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  RATE_LIMIT_DISABLED: z.coerce.boolean().default(false),
  SENTRY_DSN: z.url().optional(),
  SENTRY_ENVIRONMENT: z.string().default('inconnu'),
  CORS_ORIGINS: z.string().optional(),
})

export const config = envSchema.parse(process.env)
