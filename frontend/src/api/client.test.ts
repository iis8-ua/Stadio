import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError, UNAUTHENTICATED_EVENT, apiRequest } from './client'

function mockResponse(status: number, body?: unknown) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as unknown as Response
}

function mockFetchWithResponses(...responses: Response[]) {
  const fetchMock = vi.fn<typeof fetch>()
  responses.forEach((response) => fetchMock.mockResolvedValueOnce(response))
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

describe('cliente API centralizado', () => {
  beforeEach(() => {
    document.cookie = 'XSRF-TOKEN=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/'
    localStorage.clear()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('envía credenciales y devuelve el JSON en peticiones GET', async () => {
    const fetchMock = mockFetchWithResponses(mockResponse(200, { id: '1', name: 'STADIO' }))

    const result = await apiRequest<{ id: string; name: string }>('/public/example')

    expect(result).toEqual({ id: '1', name: 'STADIO' })
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/public/example',
      expect.objectContaining({ credentials: 'include', method: 'GET' }),
    )
    expect(localStorage.length).toBe(0)
  })

  it('obtiene la cookie CSRF y envía X-XSRF-TOKEN en escrituras', async () => {
    document.cookie = 'XSRF-TOKEN=token%20prueba; path=/'
    const fetchMock = mockFetchWithResponses(mockResponse(204), mockResponse(201, { id: '9' }))

    await apiRequest('/items', { method: 'POST', body: { name: 'Ejemplo' } })

    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      '/sanctum/csrf-cookie',
      expect.objectContaining({ credentials: 'include' }),
    )
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      '/api/items',
      expect.objectContaining({
        credentials: 'include',
        method: 'POST',
        headers: expect.any(Headers),
      }),
    )
    const [, options] = fetchMock.mock.calls[1]
    const headers = options?.headers as Headers
    expect(headers.get('X-XSRF-TOKEN')).toBe('token prueba')
    expect(headers.get('Content-Type')).toBe('application/json')
  })

  it('reintenta una vez tras refrescar CSRF cuando recibe 419', async () => {
    document.cookie = 'XSRF-TOKEN=token-viejo; path=/'
    const fetchMock = vi.fn<typeof fetch>()
    fetchMock
      .mockResolvedValueOnce(mockResponse(204))
      .mockResolvedValueOnce(mockResponse(419, { message: 'CSRF token mismatch.' }))
      .mockImplementationOnce(async () => {
        document.cookie = 'XSRF-TOKEN=token-nuevo; path=/'
        return mockResponse(204)
      })
      .mockResolvedValueOnce(mockResponse(200, { ok: true }))
    vi.stubGlobal('fetch', fetchMock)

    await expect(apiRequest('/items', { method: 'PUT', body: { name: 'Nuevo' } })).resolves.toEqual({
      ok: true,
    })

    const postCalls = fetchMock.mock.calls.filter(([url]) => url === '/api/items')
    expect(postCalls).toHaveLength(2)
    const retryHeaders = postCalls[1]?.[1]?.headers as Headers
    expect(retryHeaders.get('X-XSRF-TOKEN')).toBe('token-nuevo')
  })

  it('no reintenta más de una vez ante 419 persistente', async () => {
    const fetchMock = mockFetchWithResponses(
      mockResponse(204),
      mockResponse(419),
      mockResponse(204),
      mockResponse(419),
    )

    await expect(apiRequest('/items', { method: 'POST', body: {} })).rejects.toMatchObject({
      status: 419,
    })

    expect(fetchMock.mock.calls.filter(([url]) => url === '/api/items')).toHaveLength(2)
  })

  it('emite un evento de no autenticado ante 401', async () => {
    mockFetchWithResponses(mockResponse(401, { message: 'No autenticado.', code: 'UNAUTHENTICATED' }))
    const listener = vi.fn()
    window.addEventListener(UNAUTHENTICATED_EVENT, listener)

    await expect(apiRequest('/me')).rejects.toMatchObject({ status: 401, code: 'UNAUTHENTICATED' })
    expect(listener).toHaveBeenCalledTimes(1)

    window.removeEventListener(UNAUTHENTICATED_EVENT, listener)
  })

  it('normaliza errores 403 y 422 al esquema Error', async () => {
    mockFetchWithResponses(
      mockResponse(403, { message: 'Sin permiso.', code: 'FORBIDDEN' }),
      mockResponse(204),
      mockResponse(422, {
        message: 'Los datos no son válidos.',
        code: 'VALIDATION_ERROR',
        errors: { email: ['El correo no es válido.'] },
      }),
    )

    await expect(apiRequest('/admin')).rejects.toEqual(
      expect.objectContaining({ status: 403, code: 'FORBIDDEN', message: 'Sin permiso.' }),
    )

    try {
      await apiRequest('/items', { method: 'POST', body: {} })
      throw new Error('Debía lanzar ApiError')
    } catch (error) {
      expect(error).toBeInstanceOf(ApiError)
      expect(error).toMatchObject({
        status: 422,
        code: 'VALIDATION_ERROR',
        errors: { email: ['El correo no es válido.'] },
      })
    }
  })
})
