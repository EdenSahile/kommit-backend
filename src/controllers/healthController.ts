import type { Request, Response } from 'express'
import { checkDbHealth } from '../services/healthService/healthService.js'

export async function getDbHealth(req: Request, res: Response) {
  const isHealthy = await checkDbHealth()

  if (!isHealthy) {
    res.status(503).json({ status: 'error' })
    return
  }

  res.json({ status: 'ok' })
}
