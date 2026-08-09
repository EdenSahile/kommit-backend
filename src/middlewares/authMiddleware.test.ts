import { describe, it, expect, vi, beforeEach } from 'vitest'

// ─────────────────────────────────────────────────────
// Mock de Better Auth — getSession
//
// Forme réelle constatée dans better-auth/dist/types/api.d.mts :
//   auth.api.getSession({ headers: Headers }) → Promise<{ user, session } | null>
//
// Le middleware importe `auth` depuis `../config/auth.js` et appelle
// `auth.api.getSession({ headers })`. On mocke ce module pour isoler le test.
// ─────────────────────────────────────────────────────

const { getSessionMock } = vi.hoisted(() => ({
  getSessionMock: vi.fn(),
}))

vi.mock('../config/auth.js', () => ({
  auth: {
    api: {
      getSession: getSessionMock,
    },
  },
}))

import { requireAuth } from './authMiddleware.js'
import type { Request, Response, NextFunction } from 'express'

function makeReqResNext() {
  const req = {
    headers: { cookie: 'some-cookie' },
  } as unknown as Request

  const res = {
    status: vi.fn().mockReturnThis(),
    json: vi.fn().mockReturnThis(),
    locals: {},
  } as unknown as Response

  const next = vi.fn() as unknown as NextFunction

  return { req, res, next }
}

beforeEach(() => {
  getSessionMock.mockReset()
})

// ─────────────────────────────────────────────────────
// 4. Gestion des erreurs — middleware auth
// ─────────────────────────────────────────────────────

describe('requireAuth — CA2 : session null → 401', () => {
  it('répond 401 quand getSession renvoie null (pas de session)', async () => {
    getSessionMock.mockResolvedValue(null)
    const { req, res, next } = makeReqResNext()

    await requireAuth(req, res, next)

    expect(res.status).toHaveBeenCalledWith(401)
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ code: expect.any(String) }),
    )
    expect(next).not.toHaveBeenCalled()
  })

  it('appelle next() quand getSession renvoie une session valide', async () => {
    getSessionMock.mockResolvedValue({
      user: { id: 'u1', name: 'Alice', email: 'alice@test.com' },
      session: { id: 's1', expiresAt: new Date() },
    })
    const { req, res, next } = makeReqResNext()

    await requireAuth(req, res, next)

    expect(next).toHaveBeenCalled()
    expect(res.status).not.toHaveBeenCalled()
  })
})
