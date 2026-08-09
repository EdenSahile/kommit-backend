export type ApiError = {
  code: string
  message: string
}

function hasBody(
  error: unknown,
): error is { body: { code: string; message: string } } {
  if (!(error instanceof Error)) return false
  const e = error as unknown as Record<string, unknown>
  if (typeof e.body !== 'object' || e.body === null) return false
  const body = e.body as Record<string, unknown>
  return typeof body.code === 'string'
}

function isP2002OnEmail(error: unknown): boolean {
  if (!(error instanceof Error)) return false
  const e = error as unknown as Record<string, unknown>
  if (e.code !== 'P2002') return false
  const meta = e.meta as Record<string, unknown> | undefined
  return Array.isArray(meta?.target) && (meta!.target as string[]).includes('email')
}

const VALIDATION_CODES = new Set([
  'INVALID_EMAIL',
  'PASSWORD_TOO_SHORT',
  'INVALID_PASSWORD',
  'VALIDATION_ERROR',
])

export function mapToApiError(error: unknown): ApiError {
  if (hasBody(error)) {
    if (VALIDATION_CODES.has(error.body.code)) {
      return { code: 'VALIDATION_ERROR', message: error.body.message }
    }

    if (error.body.code === 'INVALID_EMAIL_OR_PASSWORD') {
      return { code: 'INVALID_CREDENTIALS', message: error.body.message }
    }

    if (error.body.code === 'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL') {
      return {
        code: 'EMAIL_ALREADY_EXISTS',
        message: 'Cet email est déjà utilisé',
      }
    }
  }

  if (isP2002OnEmail(error)) {
    return {
      code: 'EMAIL_ALREADY_EXISTS',
      message: 'Cet email est déjà utilisé',
    }
  }

  return { code: 'INTERNAL_ERROR', message: 'Une erreur interne est survenue' }
}

export function httpStatusForApiError(code: string): number {
  switch (code) {
    case 'VALIDATION_ERROR':
      return 422
    case 'EMAIL_ALREADY_EXISTS':
      return 409
    case 'INVALID_CREDENTIALS':
      return 401
    case 'UNAUTHORIZED':
      return 401
    default:
      return 500
  }
}
