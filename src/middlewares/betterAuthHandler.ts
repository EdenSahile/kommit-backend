import type { Request as ExpressReq, Response as ExpressRes } from 'express'
import { auth } from '../config/auth.js'
import { normalizeEmail, signupBodySchema } from '../services/authService/authService.js'
import {
  mapToApiError,
  httpStatusForApiError,
} from '../services/authErrorMapper/authErrorMapper.js'

export async function betterAuthHandler(req: ExpressReq, res: ExpressRes) {
  const rawBody = await readRawBody(req)
  const processedBody = normalizeBodyEmail(req.method ?? 'GET', rawBody)

  if (isSignupRequest(req) && processedBody) {
    const validationError = validateSignupBody(processedBody)
    if (validationError) {
      const status = httpStatusForApiError(validationError.code)
      res.status(status).json(validationError)
      return
    }
  }

  const webRequest = toWebRequest(req, processedBody)
  const webResponse = await auth.handler(webRequest)

  await writeResponse(webResponse, res)
}

function isSignupRequest(req: ExpressReq): boolean {
  return req.method === 'POST' && req.originalUrl.includes('/sign-up/email')
}

function validateSignupBody(
  rawBody: string,
): { code: string; message: string } | null {
  try {
    const body = JSON.parse(rawBody)
    const result = signupBodySchema.safeParse(body)
    if (!result.success) {
      return { code: 'VALIDATION_ERROR', message: 'Le prénom est requis' }
    }
  } catch {
    return { code: 'VALIDATION_ERROR', message: 'Corps de requête invalide' }
  }
  return null
}

function readRawBody(req: ExpressReq): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = []
    req.on('data', (chunk: Buffer) => chunks.push(chunk))
    req.on('end', () => resolve(Buffer.concat(chunks).toString()))
    req.on('error', reject)
  })
}

function normalizeBodyEmail(method: string, rawBody: string): string {
  if (method !== 'POST' || !rawBody) return rawBody
  try {
    const body = JSON.parse(rawBody)
    if (typeof body.email === 'string') {
      body.email = normalizeEmail(body.email)
      return JSON.stringify(body)
    }
  } catch {
    /* body is not JSON — pass through */
  }
  return rawBody
}

function toWebRequest(req: ExpressReq, body: string): Request {
  const protocol = req.protocol || 'http'
  const host = req.headers.host || 'localhost'
  const url = `${protocol}://${host}${req.originalUrl}`

  const headers = new Headers()
  for (const [key, value] of Object.entries(req.headers)) {
    if (value === undefined) continue
    if (Array.isArray(value)) {
      for (const v of value) headers.append(key, v)
    } else {
      headers.set(key, value)
    }
  }

  const init: RequestInit = { method: req.method, headers }
  if (req.method !== 'GET' && req.method !== 'HEAD' && body.length > 0) {
    init.body = body
  }

  return new Request(url, init)
}

async function writeResponse(
  webResponse: globalThis.Response,
  res: ExpressRes,
) {
  const body = await webResponse.text()

  if (!webResponse.ok && body) {
    try {
      const parsed = JSON.parse(body)
      if (typeof parsed.code === 'string') {
        const fakeError = new Error(parsed.message ?? '')
        Object.assign(fakeError, {
          body: { code: parsed.code, message: parsed.message ?? '' },
          statusCode: webResponse.status,
        })
        const mapped = mapToApiError(fakeError)
        const status = httpStatusForApiError(mapped.code)
        copyHeaders(webResponse, res, true)
        res.status(status).json(mapped)
        return
      }
    } catch {
      /* not JSON — fall through to default error */
    }

    copyHeaders(webResponse, res, true)
    res.status(webResponse.status).json({
      code: 'INTERNAL_ERROR',
      message: 'Une erreur interne est survenue',
    })
    return
  }

  copyHeaders(webResponse, res, false)
  res.status(webResponse.status).end(body)
}

function copyHeaders(
  webResponse: globalThis.Response,
  res: ExpressRes,
  skipContentLength: boolean,
) {
  for (const cookie of webResponse.headers.getSetCookie()) {
    res.appendHeader('set-cookie', cookie)
  }

  webResponse.headers.forEach((value, key) => {
    const lower = key.toLowerCase()
    if (lower === 'set-cookie') return
    if (lower === 'transfer-encoding') return
    if (skipContentLength && lower === 'content-length') return
    res.setHeader(key, value)
  })
}
