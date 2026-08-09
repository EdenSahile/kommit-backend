import { Router } from 'express'
import { getRoot } from '../controllers/rootController.js'
import { getDbHealth } from '../controllers/healthController.js'
import { getMe } from '../controllers/meController.js'
import { requireAuth } from '../middlewares/authMiddleware.js'

export const routes = Router()

routes.get('/', getRoot)
routes.get('/db-health', getDbHealth)
routes.get('/me', requireAuth, getMe)
