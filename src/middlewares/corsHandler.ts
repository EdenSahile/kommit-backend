import cors from 'cors'
import { allowedOrigins } from '../config/origins.js'

export const corsHandler = cors({
  origin: allowedOrigins,
  credentials: true,
})
