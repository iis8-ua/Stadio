import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ToastProvider } from '../../hooks/ToastProvider'
import { AuthProvider } from './AuthProvider'
import { useAuth } from './authContext'

interface RecordedRequest {
  url: string
  method: string
  credentials: RequestCredentials | undefined
  headers: Headers
}

const userSummary = {
  id: '1',
  email: 'cliente@stadio.test',
  name: 'Cliente Prueba',
  role: 'client',
  clientId: null,
  employeeId: null,
  trainerProfiles: [],
  permissions: ['reservas.reservar'],
  emailVerified: true,
  twoFactorEnabled: false,
  avatarUrl: null,
  joinedAt: '2026-01-01T00:00:00Z',
}

function mockResponse(status: number, body?: unknown) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as unknown as Response
}

function SessionHarness() {
  const { user, login, logout } = useAuth()

  return (
    <div>
      <p>{user ? `Sesión:${user.name}` : 'Sin sesión'}</p>
      <button
        type="button"
        onClick={() => {
          void login('cliente@stadio.test', 'Password1')
        }}
      >
        Entrar
      </button>
      <button
        type="button"
        onClick={() => {
          void logout()
        }}
      >
        Salir
      </button>
    </div>
  )
}

function renderSession() {
  return render(
    <MemoryRouter initialEntries={['/client/dashboard']}>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            <Route path="/client/dashboard" element={<SessionHarness />} />
            <Route path="/login" element={<p>Pantalla de login</p>} />
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </MemoryRouter>,
  )
}

describe('sesión web sin tokens Bearer almacenados', () => {
  let requests: RecordedRequest[]

  beforeEach(() => {
    localStorage.clear()
    localStorage.setItem('stadio.theme', 'dark')
    document.cookie = 'XSRF-TOKEN=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/'
    requests = []
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  function installFetch(getMeStatus: number) {
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      const method = (init?.method ?? 'GET').toUpperCase()
      const headers = new Headers(init?.headers)
      requests.push({
        url,
        method,
        credentials: init?.credentials,
        headers,
      })

      if (url === '/sanctum/csrf-cookie') {
        document.cookie = 'XSRF-TOKEN=csrf-web; path=/'
        return mockResponse(204)
      }

      if (url === '/api/me') {
        return getMeStatus === 200
          ? mockResponse(200, userSummary)
          : mockResponse(401, { message: 'No autenticado.', code: 'UNAUTHENTICATED' })
      }

      if (url === '/api/auth/login') {
        return mockResponse(200, {
          user: userSummary,
          activeProfile: undefined,
          token: null,
        })
      }

      if (url === '/api/auth/logout') {
        return mockResponse(204)
      }

      throw new Error(`Petición no esperada: ${method} ${url}`)
    })

    vi.stubGlobal('fetch', fetchMock)
    return fetchMock
  }

  it('hidrata la sesión web solo con cookie y GET /me sin leer ni escribir tokens', async () => {
    localStorage.clear()
    localStorage.setItem('stadio.theme', 'dark')
    const getItemSpy = vi.spyOn(Storage.prototype, 'getItem')
    const setItemSpy = vi.spyOn(Storage.prototype, 'setItem')
    const removeItemSpy = vi.spyOn(Storage.prototype, 'removeItem')
    installFetch(200)

    renderSession()

    expect(await screen.findByText('Sesión:Cliente Prueba')).toBeInTheDocument()
    expect(requests).toHaveLength(1)
    expect(requests[0].url).toBe('/api/me')
    expect(requests[0].method).toBe('GET')
    expect(requests[0].credentials).toBe('include')
    expect(requests[0].headers.has('Authorization')).toBe(false)

    const storageKeys = [
      ...getItemSpy.mock.calls,
      ...setItemSpy.mock.calls,
      ...removeItemSpy.mock.calls,
    ].map(([key]) => String(key))
    expect(storageKeys.every((key) => key === 'stadio.theme')).toBe(true)
    expect(Array.from({ length: localStorage.length }, (_, index) => localStorage.key(index))).toEqual([
      'stadio.theme',
    ])
    expect(localStorage.getItem('stadio.theme')).toBe('dark')
  })

  it('usa cookie y CSRF para login/logout sin guardar ni enviar tokens Bearer', async () => {
    installFetch(401)
    const setItemSpy = vi.spyOn(Storage.prototype, 'setItem')

    renderSession()
    expect(await screen.findByText('Sin sesión')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }))

    expect(await screen.findByText('Sesión:Cliente Prueba')).toBeInTheDocument()
    expect(requests.some((request) => request.url === '/sanctum/csrf-cookie')).toBe(true)

    const loginRequest = requests.find((request) => request.url === '/api/auth/login')
    expect(loginRequest).toBeDefined()
    expect(loginRequest?.method).toBe('POST')
    expect(loginRequest?.credentials).toBe('include')
    expect(loginRequest?.headers.has('Authorization')).toBe(false)
    expect(loginRequest?.headers.get('X-XSRF-TOKEN')).toBe('csrf-web')

    fireEvent.click(screen.getByRole('button', { name: 'Salir' }))

    expect(await screen.findByText('Pantalla de login')).toBeInTheDocument()
    const logoutRequest = requests.find((request) => request.url === '/api/auth/logout')
    expect(logoutRequest).toBeDefined()
    expect(logoutRequest?.credentials).toBe('include')
    expect(logoutRequest?.headers.has('Authorization')).toBe(false)
    expect(logoutRequest?.headers.get('X-XSRF-TOKEN')).toBe('csrf-web')

    expect(requests.every((request) => !request.headers.has('Authorization'))).toBe(true)
    expect(
      requests.every((request) => !Array.from(request.headers.values()).join(' ').includes('Bearer')),
    ).toBe(true)

    expect(setItemSpy.mock.calls.every(([key]) => String(key) === 'stadio.theme')).toBe(true)
    expect(Array.from({ length: localStorage.length }, (_, index) => localStorage.key(index))).toEqual([
      'stadio.theme',
    ])
    expect(localStorage.getItem('stadio.theme')).toBe('dark')

    await waitFor(() => expect(document.cookie).toContain('XSRF-TOKEN=csrf-web'))
  })
})
