import express from 'express'
import * as Sentry from '@sentry/node'
import { routes } from './routes/index.js'
import { corsHandler } from './middlewares/corsHandler.js'
import { betterAuthHandler } from './middlewares/betterAuthHandler.js'
import { notFoundHandler } from './middlewares/notFoundHandler.js'
import { errorHandler } from './middlewares/errorHandler.js'

export const app = express()

app.set('trust proxy', true)
app.use(corsHandler)
app.all('/api/auth/*splat', betterAuthHandler)
app.use(express.json())
app.use(routes)
app.use(notFoundHandler)
Sentry.setupExpressErrorHandler(app)
app.use(errorHandler)
