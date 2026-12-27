import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { UserSummary } from '../../api/auth'
import { UNAUTHENTICATED_EVENT } from '../../api/client'
import { ToastProvider } from '../../hooks/ToastProvider'
import { AuthProvider } from './AuthProvider'
import { useAuth } from './authContext'

const api = vi.hoisted(() => ({
  getMe: vi.fn(),
  login: vi.fn(),
  logout: vi.fn(),
}))

vi.mock('../../api/auth', () => ({
  getMe: api.getMe,
  login: api.login,
  logout: api.logout,
}))

const clientSummary: UserSummary = {
  id: '1',
  email: 'cliente@stadio.test',
  name: 'Cliente Prueba',
  role: 'client',
  clientId: null,
  employeeId: null,
  trainerProfiles: [],
  emailVerified: true,
  twoFactorEnabled: false,
  avatarUrl: null,
  joinedAt: null,
}

function SessionHarness() {
  const { user, role, logout } = useAuth()

  return (
    <div>
      <p>{user ? `${user.name}:${role}` : 'Sin sesión'}</p>
      <button
        type="button"
        onClick={() => {
          void logout()
        }}
      >
        Cerrar sesión
      </button>
    </div>
  )
}

function renderSession(initialPath = '/client/dashboard') {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<p>Pantalla de login</p>} />
            <Route path="/client/dashboard" element={<SessionHarness />} />
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </MemoryRouter>,
  )
}

describe('AuthProvider.session', () => {
  beforeEach(() => {
    api.getMe.mockReset()
    api.login.mockReset()
    api.logout.mockReset()
    localStorage.clear()
  })

  it('hidrata la sesión con GET /me sin guardar tokens en localStorage', async () => {
    api.getMe.mockResolvedValue(clientSummary)

    renderSession()

    expect(await screen.findByText('Cliente Prueba:client')).toBeInTheDocument()
    expect(api.getMe).toHaveBeenCalledTimes(1)
    expect(Array.from({ length: localStorage.length }, (_, index) => localStorage.key(index))).toEqual([])
  })

  it('cierra sesión con la API, limpia el estado y redirige a login conservando el tema', async () => {
    localStorage.setItem('stadio.theme', 'dark')
    api.getMe.mockResolvedValue(clientSummary)
    api.logout.mockResolvedValue(undefined)

    renderSession()

    expect(await screen.findByText('Cliente Prueba:client')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar sesión' }))

    await waitFor(() => expect(api.logout).toHaveBeenCalledTimes(1))
    expect(await screen.findByText('Pantalla de login')).toBeInTheDocument()
    expect(localStorage.getItem('stadio.theme')).toBe('dark')
    expect(Array.from({ length: localStorage.length }, (_, index) => localStorage.key(index))).toEqual([
      'stadio.theme',
    ])
  })

  it('redirige a login con aviso de sesión expirada ante un 401 y conserva datos guardados', async () => {
    localStorage.setItem('stadio.theme', 'dark')
    api.getMe.mockResolvedValue(clientSummary)

    renderSession()

    expect(await screen.findByText('Cliente Prueba:client')).toBeInTheDocument()

    window.dispatchEvent(
      new CustomEvent(UNAUTHENTICATED_EVENT, {
        detail: { code: 'SESSION_EXPIRED', message: 'La sesión ha expirado por inactividad.' },
      }),
    )

    expect(await screen.findByText('La sesión ha expirado por inactividad.')).toBeInTheDocument()
    expect(await screen.findByText('Pantalla de login')).toBeInTheDocument()
    expect(localStorage.getItem('stadio.theme')).toBe('dark')
    expect(api.logout).not.toHaveBeenCalled()
  })

  it('no muestra aviso de sesión expirada cuando no había sesión activa', async () => {
    api.getMe.mockResolvedValue(clientSummary)

    renderSession()

    window.dispatchEvent(new CustomEvent(UNAUTHENTICATED_EVENT))
    expect(await screen.findByText('Cliente Prueba:client')).toBeInTheDocument()
    expect(screen.queryByText(/sesión ha expirado/i)).not.toBeInTheDocument()
    expect(screen.queryByText('Pantalla de login')).not.toBeInTheDocument()
  })
})
