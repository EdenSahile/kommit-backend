import type { NextFunction, Request, Response } from 'express'
import * as Sentry from '@sentry/node'

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  const message = err instanceof Error ? err.message : String(err)
  const stack = err instanceof Error ? err.stack : undefined
  console.error(message, stack ?? '')
  Sentry.captureException(err)
  res.status(500).json({ error: 'Internal server error' })
}
