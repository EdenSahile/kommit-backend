import { describe, it, expect } from 'vitest'
import { mapToApiError } from './authErrorMapper.js'

// ─────────────────────────────────────────────────────
// Forme réelle des erreurs Better Auth (constatée dans le source) :
//
//   APIError.from("UNAUTHORIZED", BASE_ERROR_CODES.INVALID_EMAIL_OR_PASSWORD)
//   → instance de APIError (extends Error) avec :
//     - status: "UNAUTHORIZED"
//     - statusCode: 401
//     - body: { message: "Invalid email or password", code: "INVALID_EMAIL_OR_PASSWORD" }
//
//   APIError.from("BAD_REQUEST", BASE_ERROR_CODES.INVALID_EMAIL)
//   → body: { message: "Invalid email", code: "INVALID_EMAIL" }
//
//   APIError.from("BAD_REQUEST", BASE_ERROR_CODES.PASSWORD_TOO_SHORT)
//   → body: { message: "Password too short", code: "PASSWORD_TOO_SHORT" }
//
// Forme réelle de l'erreur Prisma P2002 (constatée dans le source) :
//
//   new PrismaClientKnownRequestError(message, { code: "P2002", clientVersion, meta: { target: ['email'] } })
//   → instance avec .code = "P2002", .meta = { target: ['email'] }
// ─────────────────────────────────────────────────────

// Helper : fabrique un objet qui imite la forme d'un APIError Better Auth.
// On ne peut pas instancier la vraie classe sans importer tout better-call,
// mais mapToApiError doit fonctionner sur la forme observable (duck typing).
function makeBetterAuthError(
  status: string,
  body: { message: string; code: string },
  statusCode: number,
) {
  const err = new Error(body.message)
  Object.assign(err, { status, body, statusCode })
  return err
}

// Helper : fabrique un objet qui imite PrismaClientKnownRequestError.
function makePrismaP2002Error(target: string[]) {
  const err = new Error(
    'Unique constraint failed on the fields: (`' + target.join('`,`') + '`)',
  )
  err.name = 'PrismaClientKnownRequestError'
  Object.assign(err, {
    code: 'P2002',
    clientVersion: '7.9.1',
    meta: { target },
  })
  return err
}

// ─────────────────────────────────────────────────────
// 2. Valeurs refusées — mapping erreur email/mdp
// ─────────────────────────────────────────────────────

describe('mapToApiError — CA10 : email ou mot de passe invalide', () => {
  it('mappe INVALID_EMAIL Better Auth → INVALID_CREDENTIALS (RM13)', () => {
    // Au signin, Better Auth valide le format avant de chercher en base. Sortir
    // ce cas en VALIDATION_ERROR révélerait que l'email n'existe pas ; RM13 veut
    // un message générique, identique à celui d'un mot de passe faux.
    const baError = makeBetterAuthError('BAD_REQUEST', {
      message: 'Invalid email',
      code: 'INVALID_EMAIL',
    }, 400)

    const apiErrorForMalformedEmail = mapToApiError(baError)

    expect(apiErrorForMalformedEmail).toEqual({
      code: 'INVALID_CREDENTIALS',
      message: 'Email ou mot de passe incorrect',
    })
  })

  it('mappe PASSWORD_TOO_SHORT Better Auth → VALIDATION_ERROR', () => {
    const baError = makeBetterAuthError('BAD_REQUEST', {
      message: 'Password too short',
      code: 'PASSWORD_TOO_SHORT',
    }, 400)

    const result = mapToApiError(baError)

    expect(result.code).toBe('VALIDATION_ERROR')
  })

  it('mappe INVALID_PASSWORD Better Auth → VALIDATION_ERROR', () => {
    const baError = makeBetterAuthError('BAD_REQUEST', {
      message: 'Invalid password',
      code: 'INVALID_PASSWORD',
    }, 400)

    const result = mapToApiError(baError)

    expect(result.code).toBe('VALIDATION_ERROR')
  })
})

// ─────────────────────────────────────────────────────
// 3. Unicité de l'email — mapping erreur Prisma P2002
// ─────────────────────────────────────────────────────

describe('mapToApiError — CA9 : email déjà utilisé (Prisma P2002)', () => {
  it('mappe PrismaClientKnownRequestError P2002 sur email → EMAIL_ALREADY_EXISTS', () => {
    const prismaError = makePrismaP2002Error(['email'])

    const result = mapToApiError(prismaError)

    expect(result.code).toBe('EMAIL_ALREADY_EXISTS')
    expect(result.message).toBeDefined()
    expect(typeof result.message).toBe('string')
  })

  it('mappe P2002 sur un champ autre que email → INTERNAL_ERROR (pas EMAIL_ALREADY_EXISTS)', () => {
    const prismaError = makePrismaP2002Error(['username'])

    const result = mapToApiError(prismaError)

    expect(result.code).not.toBe('EMAIL_ALREADY_EXISTS')
  })
})

// ─────────────────────────────────────────────────────
// 4. Gestion des erreurs — mapping erreur signin
// ─────────────────────────────────────────────────────

describe('mapToApiError — CA13 : identifiants incorrects', () => {
  it('mappe INVALID_EMAIL_OR_PASSWORD Better Auth → INVALID_CREDENTIALS', () => {
    const baError = makeBetterAuthError('UNAUTHORIZED', {
      message: 'Invalid email or password',
      code: 'INVALID_EMAIL_OR_PASSWORD',
    }, 401)

    const apiErrorForBadCredentials = mapToApiError(baError)

    // Message écrit par le back, pas relayé : Better Auth répond en anglais.
    expect(apiErrorForBadCredentials).toEqual({
      code: 'INVALID_CREDENTIALS',
      message: 'Email ou mot de passe incorrect',
    })
  })
})

// ─────────────────────────────────────────────────────
// 4. Gestion des erreurs — classification INTERNAL_ERROR vs erreur métier
// ─────────────────────────────────────────────────────

describe('mapToApiError — CA18/CA19 : classification INTERNAL_ERROR', () => {
  it('mappe une erreur générique (non reconnue) → INTERNAL_ERROR', () => {
    const genericError = new Error('Something broke')

    const result = mapToApiError(genericError)

    expect(result.code).toBe('INTERNAL_ERROR')
    expect(result.message).toBeDefined()
  })

  it('mappe une erreur non-Error (string) → INTERNAL_ERROR', () => {
    const result = mapToApiError('crash inattendu')

    expect(result.code).toBe('INTERNAL_ERROR')
  })

  it('mappe null → INTERNAL_ERROR', () => {
    const result = mapToApiError(null)

    expect(result.code).toBe('INTERNAL_ERROR')
  })

  it('ne mappe PAS une erreur métier connue (INVALID_EMAIL) en INTERNAL_ERROR', () => {
    const baError = makeBetterAuthError('BAD_REQUEST', {
      message: 'Invalid email',
      code: 'INVALID_EMAIL',
    }, 400)

    const result = mapToApiError(baError)

    expect(result.code).not.toBe('INTERNAL_ERROR')
  })

  it('ne mappe PAS INVALID_EMAIL_OR_PASSWORD en INTERNAL_ERROR', () => {
    const baError = makeBetterAuthError('UNAUTHORIZED', {
      message: 'Invalid email or password',
      code: 'INVALID_EMAIL_OR_PASSWORD',
    }, 401)

    const result = mapToApiError(baError)

    expect(result.code).not.toBe('INTERNAL_ERROR')
  })

  it('ne mappe PAS un P2002 email en INTERNAL_ERROR', () => {
    const prismaError = makePrismaP2002Error(['email'])

    const result = mapToApiError(prismaError)

    expect(result.code).not.toBe('INTERNAL_ERROR')
  })
})
