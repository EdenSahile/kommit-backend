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
  'PASSWORD_TOO_SHORT',
  'INVALID_PASSWORD',
  'VALIDATION_ERROR',
])

// Au signin, Better Auth valide le format de l'email AVANT de chercher en base et
// lève INVALID_EMAIL. Le traiter comme une erreur de validation révélerait que
// l'email n'existe pas : RM13 impose au contraire un message générique, qui ne dit
// jamais lequel des 2 champs est faux. Les 2 codes sortent donc identiques.
const CREDENTIALS_CODES = new Set(['INVALID_EMAIL', 'INVALID_EMAIL_OR_PASSWORD'])

// Message écrit ici, et non relayé depuis Better Auth, qui répond en anglais
// (« Invalid email », « Invalid email or password ») dans une interface française.
const INVALID_CREDENTIALS_MESSAGE = 'Email ou mot de passe incorrect'

export function mapToApiError(error: unknown): ApiError {
  if (hasBody(error)) {
    if (VALIDATION_CODES.has(error.body.code)) {
      return { code: 'VALIDATION_ERROR', message: error.body.message }
    }

    if (CREDENTIALS_CODES.has(error.body.code)) {
      return {
        code: 'INVALID_CREDENTIALS',
        message: INVALID_CREDENTIALS_MESSAGE,
      }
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
