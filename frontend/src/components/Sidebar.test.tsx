import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { useState } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import {
  Activity,
  CalendarDays,
  LayoutDashboard,
  Settings,
  Sparkles,
  Users,
} from 'lucide-react'
import { AuthContext, type AuthContextValue } from '../features/auth/authContext'
import { ToastProvider } from '../hooks/ToastProvider'
import { TrainerLayout } from '../layouts/TrainerLayout'
import { LayoutShell } from '../layouts/LayoutShell'
import type { TrainerProfile } from '../types'
import type { NavItem } from './Sidebar'
import { SidebarContent } from './Sidebar'

function authValue(overrides: Partial<AuthContextValue> = {}): AuthContextValue {
  return {
    user: {
      id: '1',
      name: 'Marta Prueba',
      email: 'marta@stadio.test',
      role: 'trainer',
      trainerProfiles: ['personal', 'class_instructor'],
      activeProfile: 'personal',
      permissions: ['ia.usar'],
      avatarUrl: null,
      clientId: null,
      employeeId: 'emp-1',
    },
    role: 'trainer',
    trainerProfile: 'personal',
    trainerProfiles: ['personal', 'class_instructor'],
    permissions: ['ia.usar'],
    isLoading: false,
    login: vi.fn(async () => {
      throw new Error('No usado')
    }),
    logout: vi.fn(),
    setTrainerProfile: vi.fn(),
    ...overrides,
  }
}

describe('Sidebar', () => {
  it('muestra los elementos recibidos y ejecuta el cierre de sesión', () => {
    const onLogout = vi.fn()

    render(
      <MemoryRouter>
        <SidebarContent
          items={[{ to: '/client/dashboard', label: 'Inicio', icon: LayoutDashboard }]}
          onLogout={onLogout}
          userName="Cliente Prueba"
          userRole="Cliente"
          initials="CP"
          color="#2563eb"
        />
      </MemoryRouter>,
    )

    expect(screen.getByRole('link', { name: 'Inicio' })).toBeInTheDocument()
    expect(screen.getByText('Cliente Prueba')).toBeInTheDocument()
    expect(screen.getByText('Cliente')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Cerrar sesión' }))

    expect(onLogout).toHaveBeenCalledTimes(1)
  })

  it('filtra el menú por perfil activo y permisos efectivos', () => {
    const navItems: NavItem[] = [
      { to: '/trainer/dashboard', label: 'Inicio', icon: LayoutDashboard },
      { to: '/trainer/clients', label: 'Clientes', icon: Users, profiles: ['personal'] },
      {
        to: '/trainer/classes',
        label: 'Clases',
        icon: CalendarDays,
        permission: 'clases.gestionar',
        profiles: ['class_instructor'],
      },
      {
        to: '/trainer/ai',
        label: 'IA',
        icon: Sparkles,
        permission: 'ia.usar',
        profiles: ['personal', 'fitness_instructor', 'sports_monitor'],
      },
      {
        to: '/trainer/floor',
        label: 'Sala',
        icon: Activity,
        permission: 'sala.gestionar',
        profiles: ['fitness_instructor'],
      },
      {
        to: '/admin/settings',
        label: 'Configuración',
        icon: Settings,
        permission: 'config.editar',
      },
    ]

    render(
      <MemoryRouter>
        <AuthContext.Provider value={authValue()}>
          <LayoutShell
            navItems={navItems}
            userName="Marta Prueba"
            userRole="Entrenador personal"
            initials="MP"
            color="#d71920"
            profileTo="/trainer/profile"
          />
        </AuthContext.Provider>
      </MemoryRouter>,
    )

    expect(screen.getByRole('link', { name: 'Inicio' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Clientes' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'IA' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Clases' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Sala' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Configuración' })).not.toBeInTheDocument()
  })

  it('oculta los enlaces a módulos aún no implementados', () => {
    const navItems: NavItem[] = [
      { to: '/client/dashboard', label: 'Inicio', icon: LayoutDashboard },
      { to: '/client/training', label: 'Entrenamiento', icon: Activity },
      { to: '/client/profile', label: 'Perfil', icon: Users },
    ]

    render(
      <MemoryRouter>
        <AuthContext.Provider
          value={authValue({
            role: 'client',
            trainerProfile: null,
            trainerProfiles: [],
            user: {
              id: '1',
              name: 'Cliente Prueba',
              email: 'cliente@stadio.test',
              role: 'client',
              trainerProfiles: [],
              activeProfile: null,
              permissions: [],
              avatarUrl: null,
              clientId: null,
              employeeId: null,
            },
          })}
        >
          <LayoutShell
            navItems={navItems}
            userName="Cliente Prueba"
            userRole="Cliente"
            initials="CP"
            color="#2563eb"
            profileTo="/client/profile"
          />
        </AuthContext.Provider>
      </MemoryRouter>,
    )

    expect(screen.getByRole('link', { name: 'Inicio' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Perfil' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Entrenamiento' })).not.toBeInTheDocument()
  })

  it('actualiza el perfil activo desde la cabecera y refresca el menú', async () => {
    let setProfile: (profile: TrainerProfile) => void = () => {}
    const setTrainerProfile = vi.fn(async (profile: TrainerProfile) => {
      setProfile(profile)
    })

    function Harness() {
      const [profile, updateProfile] = useState<TrainerProfile>('personal')
      setProfile = updateProfile
      const base = authValue({
        trainerProfile: profile,
        permissions: profile === 'personal' ? ['ia.usar'] : ['ia.usar', 'clases.gestionar'],
      })

      return (
        <AuthContext.Provider
          value={{
            ...base,
            setTrainerProfile,
          }}
        >
          <TrainerLayout />
        </AuthContext.Provider>
      )
    }

    render(
      <MemoryRouter>
        <ToastProvider>
          <Harness />
        </ToastProvider>
      </MemoryRouter>,
    )

    expect(screen.getByRole('link', { name: 'Clientes' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Clases' })).not.toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('Cambiar de rol'), {
      target: { value: 'class_instructor' },
    })

    await waitFor(() => expect(setTrainerProfile).toHaveBeenCalledWith('class_instructor'))
    expect(await screen.findByRole('link', { name: 'Clases' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Clientes' })).not.toBeInTheDocument()
  })
})
