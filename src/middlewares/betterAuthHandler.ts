import { toNodeHandler } from 'better-auth/node'
import { auth } from '../config/auth.js'

export const betterAuthHandler = toNodeHandler(auth)
