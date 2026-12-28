import type { components } from './schema'

type ErrorPayload = components['schemas']['Error']

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') || '/api'
export const CSRF_COOKIE_URL = '/sanctum/csrf-cookie'
export const UNAUTHENTICATED_EVENT = 'stadio:unauthenticated'

const WRITE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE'])

const DEFAULT_ERROR_MESSAGES: Record<number, string> = {
  401: 'No autenticado.',
  403: 'No tienes permiso para realizar esta acción.',
  404: 'Recurso no encontrado.',
  409: 'Conflicto con el estado actual del recurso.',
  419: 'La sesión ha caducado. Vuelve a intentarlo.',
  422: 'Los datos proporcionados no son válidos.',
  500: 'Error interno del servidor.',
}

const DEFAULT_ERROR_CODES: Record<number, string> = {
  401: 'UNAUTHENTICATED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  409: 'CONFLICT',
  419: 'CSRF_TOKEN_MISMATCH',
  422: 'VALIDATION_ERROR',
  500: 'INTERNAL_SERVER_ERROR',
}

export class ApiError extends Error {
  readonly status: number
  readonly code?: string
  readonly errors?: Record<string, string[]>

  constructor(status: number, payload?: Partial<ErrorPayload>) {
    super(payload?.message || DEFAULT_ERROR_MESSAGES[status] || 'Error en la petición.')
    this.name = 'ApiError'
    this.status = status
    this.code = payload?.code
    this.errors = payload?.errors
  }
}

export type ApiRequestOptions = Omit<RequestInit, 'body' | 'headers'> & {
  body?: unknown
  headers?: HeadersInit
}

function buildUrl(path: string): string {
  if (/^https?:\/\//.test(path)) {
    return path
  }
  const base = API_BASE_URL.replace(/\/$/, '')
  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  return `${base}${normalizedPath}`
}

function readCookie(name: string): string | null {
  const prefix = `${name}=`
  const cookie = document.cookie
    .split('; ')
    .find((row) => row.startsWith(prefix))
  if (!cookie) {
    return null
  }
  return decodeURIComponent(cookie.slice(prefix.length))
}

async function fetchCsrfCookie(): Promise<void> {
  const response = await fetch(CSRF_COOKIE_URL, {
    method: 'GET',
    credentials: 'include',
    headers: { Accept: 'application/json' },
  })
  if (!response.ok) {
    throw new ApiError(response.status, {
      message: 'No se pudo obtener la cookie CSRF.',
      code: 'CSRF_COOKIE_ERROR',
    })
  }
}

async function parseErrorPayload(response: Response): Promise<Partial<ErrorPayload>> {
  let payload: Partial<ErrorPayload> | undefined
  try {
    payload = (await response.json()) as Partial<ErrorPayload> | undefined
  } catch {
    payload = undefined
  }
  if (payload && typeof payload === 'object' && typeof payload.message === 'string') {
    return payload
  }
  return {
    message: DEFAULT_ERROR_MESSAGES[response.status],
    code: DEFAULT_ERROR_CODES[response.status] ?? `HTTP_${response.status}`,
  }
}

async function sendRequest<T>(
  path: string,
  options: ApiRequestOptions,
  retriedAfterCsrf: boolean,
): Promise<T> {
  const method = (options.method ?? 'GET').toUpperCase()
  const isWrite = WRITE_METHODS.has(method)
  const headers = new Headers(options.headers)

  headers.set('Accept', 'application/json')

  if (isWrite && !retriedAfterCsrf) {
    await fetchCsrfCookie()
  }

  if (isWrite) {
    const token = readCookie('XSRF-TOKEN')
    if (token) {
      headers.set('X-XSRF-TOKEN', token)
    }
  }

  let body: BodyInit | undefined
  if (typeof FormData !== 'undefined' && options.body instanceof FormData) {
    body = options.body
  } else if (options.body !== undefined) {
    headers.set('Content-Type', 'application/json')
    body = JSON.stringify(options.body)
  }

  const response = await fetch(buildUrl(path), {
    ...options,
    method,
    credentials: 'include',
    headers,
    body,
  })

  if (response.status === 419 && isWrite && !retriedAfterCsrf) {
    await fetchCsrfCookie()
    return sendRequest<T>(path, options, true)
  }

  if (!response.ok) {
    const payload = await parseErrorPayload(response)
    if (response.status === 401 && typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent(UNAUTHENTICATED_EVENT, {
          detail: { message: payload.message, code: payload.code },
        }),
      )
    }
    throw new ApiError(response.status, payload)
  }

  if (response.status === 204) {
    return undefined as T
  }

  return (await response.json()) as T
}

export function apiRequest<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  return sendRequest<T>(path, options, false)
}

export const apiClient = {
  request: apiRequest,
  get: <T>(path: string, options: ApiRequestOptions = {}) =>
    apiRequest<T>(path, { ...options, method: 'GET' }),
  post: <T>(path: string, body?: unknown, options: ApiRequestOptions = {}) =>
    apiRequest<T>(path, { ...options, method: 'POST', body }),
  put: <T>(path: string, body?: unknown, options: ApiRequestOptions = {}) =>
    apiRequest<T>(path, { ...options, method: 'PUT', body }),
  patch: <T>(path: string, body?: unknown, options: ApiRequestOptions = {}) =>
    apiRequest<T>(path, { ...options, method: 'PATCH', body }),
  delete: <T>(path: string, options: ApiRequestOptions = {}) =>
    apiRequest<T>(path, { ...options, method: 'DELETE' }),
}
