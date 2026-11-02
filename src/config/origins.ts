import { config } from './env.js'

const localOrigins = [
  'http://localhost:5173',
  'http://localhost:5174',
  'http://localhost:5175',
  'http://localhost:5176',
]

const extraOrigins = config.CORS_ORIGINS
  ? config.CORS_ORIGINS.split(',')
  : []

export const allowedOrigins = [...localOrigins, ...extraOrigins]
