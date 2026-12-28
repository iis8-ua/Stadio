import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import type { Role } from '../../types'
import { AuthContext, type AuthContextValue } from './authContext'
import { RequireRole } from './RequireRole'

function authValue(overrides: Partial<AuthContextValue> = {}): AuthContextValue {
  return {
    user: null,
    role: null,
    trainerProfile: null,
    trainerProfiles: [],
    permissions: [],
    isLoading: false,
    login: vi.fn(async () => {
      throw new Error('No usado')
    }),
    logout: vi.fn(),
    setTrainerProfile: vi.fn(),
    ...overrides,
  }
}

function renderGuarded(allowedRole: Role | Role[], value: AuthContextValue) {
  return render(
    <MemoryRouter initialEntries={['/admin/notifications']}>
      <AuthContext.Provider value={value}>
        <Routes>
          <Route path="/login" element={<p>Pantalla de login</p>} />
          <Route path="/client/dashboard" element={<p>Inicio cliente</p>} />
          <Route path="/trainer/dashboard" element={<p>Inicio personal</p>} />
          <Route path="/maintenance/incidents" element={<p>Incidencias</p>} />
          <Route
            path="/admin/notifications"
            element={
              <RequireRole role={allowedRole}>
                <p>Contenido protegido</p>
              </RequireRole>
            }
          />
        </Routes>
      </AuthContext.Provider>
    </MemoryRouter>,
  )
}

describe('RequireRole', () => {
  it('redirige a login cuando no hay sesión', () => {
    renderGuarded('admin', authValue())

    expect(screen.getByText('Pantalla de login')).toBeInTheDocument()
    expect(screen.queryByText('Contenido protegido')).not.toBeInTheDocument()
  })

  it('bloquea por URL directa y redirige al espacio del rol autenticado', () => {
    renderGuarded('admin', authValue({ role: 'client' }))

    expect(screen.getByText('Inicio cliente')).toBeInTheDocument()
    expect(screen.queryByText('Contenido protegido')).not.toBeInTheDocument()
  })

  it('permite el acceso a los roles autorizados', () => {
    renderGuarded(['admin', 'reception'], authValue({ role: 'reception' }))

    expect(screen.getByText('Contenido protegido')).toBeInTheDocument()
  })

  it('muestra el estado de carga mientras se hidrata la sesión', () => {
    renderGuarded('admin', authValue({ isLoading: true }))

    expect(screen.getByText('Cargando…')).toBeInTheDocument()
  })
})
