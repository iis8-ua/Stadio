import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import type { Role } from '../../types'
import { AuthContext, type AuthContextValue } from './authContext'
import { RequireAdminTwoFactor } from './RequireAdminTwoFactor'

function authValue(role: Role, twoFactorEnabled: boolean): AuthContextValue {
  return {
    user: {
      id: '1',
      name: 'Usuario Prueba',
      email: 'usuario@stadio.test',
      role,
      trainerProfiles: [],
      activeProfile: null,
      permissions: [],
      twoFactorEnabled,
    },
    role,
    trainerProfile: null,
    trainerProfiles: [],
    permissions: [],
    isLoading: false,
    login: vi.fn(async () => {
      throw new Error('No usado')
    }),
    logout: vi.fn(),
    setTrainerProfile: vi.fn(),
  }
}

function renderGuard(value: AuthContextValue, initialPath: string) {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <AuthContext.Provider value={value}>
        <Routes>
          <Route path="/login" element={<p>Pantalla de login</p>} />
          <Route
            path="/admin/dashboard"
            element={
              <RequireAdminTwoFactor>
                <p>Panel administración</p>
              </RequireAdminTwoFactor>
            }
          />
          <Route
            path="/admin/settings"
            element={
              <RequireAdminTwoFactor>
                <p>Configuración 2FA obligatoria</p>
              </RequireAdminTwoFactor>
            }
          />
        </Routes>
      </AuthContext.Provider>
    </MemoryRouter>,
  )
}

describe('RequireAdminTwoFactor', () => {
  it('redirige a configuración cuando administración no tiene 2FA confirmada', () => {
    renderGuard(authValue('admin', false), '/admin/dashboard')

    expect(screen.getByText('Configuración 2FA obligatoria')).toBeInTheDocument()
    expect(screen.queryByText('Panel administración')).not.toBeInTheDocument()
  })

  it('permite la ruta de configuración para completar el alta de 2FA', () => {
    renderGuard(authValue('admin', false), '/admin/settings')

    expect(screen.getByText('Configuración 2FA obligatoria')).toBeInTheDocument()
  })

  it('permite el panel cuando administración tiene 2FA confirmada', () => {
    renderGuard(authValue('admin', true), '/admin/dashboard')

    expect(screen.getByText('Panel administración')).toBeInTheDocument()
  })

  it('no bloquea el portal de recepción', () => {
    renderGuard(authValue('reception', false), '/admin/dashboard')

    expect(screen.getByText('Panel administración')).toBeInTheDocument()
  })
})
