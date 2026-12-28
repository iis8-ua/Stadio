import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import type { TrainerProfile } from '../../types'
import { AuthContext, type AuthContextValue } from './authContext'
import { RequireProfile } from './RequireProfile'

function authValue(
  trainerProfile: TrainerProfile | null,
  overrides: Partial<AuthContextValue> = {},
): AuthContextValue {
  return {
    user: null,
    role: 'trainer',
    trainerProfile,
    trainerProfiles: ['personal', 'class_instructor'],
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

function renderProfileGuard(
  allowedProfile: TrainerProfile | TrainerProfile[],
  value: AuthContextValue,
  initialPath: string,
) {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <AuthContext.Provider value={value}>
        <Routes>
          <Route path="/trainer/dashboard" element={<p>Inicio personal</p>} />
          <Route
            path="/trainer/clients"
            element={
              <RequireProfile profile={allowedProfile}>
                <p>Clientes personales</p>
              </RequireProfile>
            }
          />
          <Route
            path="/trainer/classes"
            element={
              <RequireProfile profile={allowedProfile}>
                <p>Clases colectivas</p>
              </RequireProfile>
            }
          />
        </Routes>
      </AuthContext.Provider>
    </MemoryRouter>,
  )
}

describe('RequireProfile', () => {
  it('permite el acceso al perfil activo autorizado', () => {
    renderProfileGuard('personal', authValue('personal'), '/trainer/clients')

    expect(screen.getByText('Clientes personales')).toBeInTheDocument()
  })

  it('bloquea la URL directa de otro perfil y redirige al inicio personal', () => {
    renderProfileGuard('class_instructor', authValue('personal'), '/trainer/classes')

    expect(screen.getByText('Inicio personal')).toBeInTheDocument()
    expect(screen.queryByText('Clases colectivas')).not.toBeInTheDocument()
  })

  it('acepta varios perfiles permitidos', () => {
    renderProfileGuard(
      ['personal', 'class_instructor'],
      authValue('class_instructor'),
      '/trainer/classes',
    )

    expect(screen.getByText('Clases colectivas')).toBeInTheDocument()
  })

  it('redirige si el personal no tiene perfil activo', () => {
    renderProfileGuard('personal', authValue(null), '/trainer/clients')

    expect(screen.getByText('Inicio personal')).toBeInTheDocument()
  })
})
