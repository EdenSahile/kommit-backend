import type { NextFunction, Request, Response } from 'express'

export async function requireAuth(_req: Request, _res: Response, next: NextFunction) {
  next()
}
