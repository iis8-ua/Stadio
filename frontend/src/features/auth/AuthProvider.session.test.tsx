import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { AuthSession, UserSummary } from '../../api/auth'
import { UNAUTHENTICATED_EVENT } from '../../api/client'
import { ToastProvider } from '../../hooks/ToastProvider'
import { AuthProvider } from './AuthProvider'
import { useAuth } from './authContext'

const api = vi.hoisted(() => ({
  getMe: vi.fn(),
  login: vi.fn(),
  logout: vi.fn(),
  switchActiveProfile: vi.fn(),
}))

vi.mock('../../api/auth', () => ({
  getMe: api.getMe,
  login: api.login,
  logout: api.logout,
  switchActiveProfile: api.switchActiveProfile,
}))

const clientSummary: UserSummary = {
  id: '1',
  email: 'cliente@stadio.test',
  name: 'Cliente Prueba',
  role: 'client',
  clientId: null,
  employeeId: null,
  trainerProfiles: [],
  permissions: ['reservas.reservar', 'ia.usar'],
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

function TrainerSessionHarness() {
  const { user, role, permissions, setTrainerProfile } = useAuth()

  return (
    <div>
      <p>{user ? `${user.name}:${role}` : 'Sin sesión'}</p>
      <p>{permissions.join(',')}</p>
      <button
        type="button"
        onClick={() => {
          void setTrainerProfile('class_instructor')
        }}
      >
        Cambiar perfil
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
            <Route path="/trainer/dashboard" element={<TrainerSessionHarness />} />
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
    api.switchActiveProfile.mockReset()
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

  it('actualiza perfil activo y permisos mediante PATCH /me/active-profile', async () => {
    const trainerSummary: UserSummary = {
      id: '2',
      email: 'marta@stadio.test',
      name: 'Marta Prueba',
      role: 'trainer',
      clientId: null,
      employeeId: 'emp-1',
      trainerProfiles: ['personal', 'class_instructor'],
      activeProfile: 'personal',
      permissions: ['ia.usar'],
      emailVerified: true,
      twoFactorEnabled: false,
      avatarUrl: null,
      joinedAt: null,
    }
    const updated: AuthSession = {
      user: {
        ...trainerSummary,
        activeProfile: 'class_instructor',
        permissions: ['ia.usar', 'clases.gestionar'],
      },
      activeProfile: 'class_instructor',
      token: null,
    }

    api.getMe.mockResolvedValue(trainerSummary)
    api.switchActiveProfile.mockResolvedValue(updated)

    renderSession('/trainer/dashboard')

    expect(await screen.findByText('Marta Prueba:trainer')).toBeInTheDocument()
    expect(screen.getByText('ia.usar')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Cambiar perfil' }))

    await waitFor(() =>
      expect(api.switchActiveProfile).toHaveBeenCalledWith('class_instructor'),
    )
    expect(await screen.findByText('ia.usar,clases.gestionar')).toBeInTheDocument()
  })
})
