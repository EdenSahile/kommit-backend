import type { NextFunction, Request, Response } from 'express'
import { auth } from '../config/auth.js'

export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const session = await auth.api.getSession({
    headers: new Headers(req.headers as Record<string, string>),
  })

  if (!session) {
    res.status(401).json({ code: 'UNAUTHORIZED', message: 'Authentification requise' })
    return
  }

  res.locals.session = session
  next()
}
