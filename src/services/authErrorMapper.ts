export type ApiError = {
  code: string
  message: string
}

export function mapToApiError(_error: unknown): ApiError {
  return { code: 'INTERNAL_ERROR', message: 'Une erreur interne est survenue' }
}
