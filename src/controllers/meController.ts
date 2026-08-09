import type { Request, Response } from 'express'

export function getMe(req: Request, res: Response) {
  const { user } = res.locals.session
  res.json({ user })
}
