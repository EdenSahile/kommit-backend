import type { NextFunction, Request, Response } from 'express'
import { auth } from '../config/auth.js'

function toHeaders(reqHeaders: Request['headers']): Headers {
  const headers = new Headers()
  for (const [key, value] of Object.entries(reqHeaders)) {
    if (value === undefined) continue
    if (Array.isArray(value)) {
      for (const v of value) headers.append(key, v)
    } else {
      headers.set(key, value)
    }
  }
  return headers
}

export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const session = await auth.api.getSession({
    headers: toHeaders(req.headers),
  })

  if (!session) {
    res.status(401).json({ code: 'UNAUTHORIZED', message: 'Authentification requise' })
    return
  }

  res.locals.session = session
  next()
}
