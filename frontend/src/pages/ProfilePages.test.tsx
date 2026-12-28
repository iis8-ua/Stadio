import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { components } from '../api/schema'
import { ApiError } from '../api/client'
import { AuthContext, type AuthContextValue } from '../features/auth/authContext'
import { ToastProvider } from '../hooks/ToastProvider'
import { AdminProfile } from './AdminProfile'
import { ClientProfile } from './ClientProfile'
import { MaintenanceProfile } from './MaintenanceProfile'
import { TrainerProfile } from './TrainerProfile'

type UserSummary = components['schemas']['UserSummary']

const profileApi = vi.hoisted(() => ({
  getProfile: vi.fn(),
  updateProfile: vi.fn(),
  getPreferences: vi.fn(),
  updatePreferences: vi.fn(),
  uploadAvatar: vi.fn(),
  deleteAvatar: vi.fn(),
}))

const authApi = vi.hoisted(() => ({
  resendVerification: vi.fn(),
  changePassword: vi.fn(),
}))

vi.mock('../api/profile', () => profileApi)
vi.mock('../api/auth', () => authApi)

const baseProfile: UserSummary = {
  id: '1',
  email: 'cliente@stadio.test',
  name: 'Cliente',
  lastName: 'Prueba',
  role: 'client',
  phone: '600123123',
  sex: 'Mujer',
  birthDate: '1990-05-10',
  address: 'Calle Mayor 1',
  city: 'Madrid',
  postalCode: '28001',
  goal: 'Fuerza',
  weight: 65,
  targetWeight: 60,
  frequency: '3 días/semana',
  skills: ['Fuerza'],
  certifications: ['NSCA-CPT'],
  languages: 'Español',
  bio: 'Biografía',
  emailVerified: false,
  twoFactorEnabled: false,
  avatarUrl: null,
  joinedAt: '2026-01-01T00:00:00Z',
}

const defaultPreferences = {
  theme: 'light' as const,
  language: 'es' as const,
  weightUnit: 'kg' as const,
  notifications: { email: true, push: true, inApp: true },
}

function authValue(role: UserSummary['role']): AuthContextValue {
  return {
    user: {
      id: '1',
      name: 'Usuario Prueba',
      email: 'usuario@stadio.test',
      role,
      trainerProfiles: role === 'trainer' ? ['personal', 'class_instructor'] : [],
      activeProfile: role === 'trainer' ? 'class_instructor' : null,
      permissions: [],
    },
    role,
    trainerProfile: role === 'trainer' ? 'class_instructor' : null,
    trainerProfiles: role === 'trainer' ? ['personal', 'class_instructor'] : [],
    permissions: [],
    isLoading: false,
    login: vi.fn(async () => {
      throw new Error('No usado')
    }),
    logout: vi.fn(),
    setTrainerProfile: vi.fn(),
  }
}

function renderPage(element: React.ReactNode, role: UserSummary['role'] = 'client') {
  return render(
    <MemoryRouter>
      <ToastProvider>
        <AuthContext.Provider value={authValue(role)}>{element}</AuthContext.Provider>
      </ToastProvider>
    </MemoryRouter>,
  )
}

describe('ProfilePages', () => {
  beforeEach(() => {
    profileApi.getProfile.mockReset()
    profileApi.updateProfile.mockReset()
    profileApi.getPreferences.mockReset()
    profileApi.updatePreferences.mockReset()
    profileApi.uploadAvatar.mockReset()
    profileApi.deleteAvatar.mockReset()
    authApi.resendVerification.mockReset()
    authApi.changePassword.mockReset()

    profileApi.getProfile.mockResolvedValue(baseProfile)
    profileApi.getPreferences.mockResolvedValue(defaultPreferences)
    profileApi.updatePreferences.mockImplementation(async (next: unknown) => next)
    profileApi.updateProfile.mockImplementation(async (payload: Record<string, unknown>) => ({
      ...baseProfile,
      ...payload,
    }))
  })

  it('muestra el perfil de cliente, iniciales, aviso de verificación y reenvío', async () => {
    authApi.resendVerification.mockResolvedValue(undefined)
    renderPage(<ClientProfile />)

    expect(await screen.findByRole('heading', { name: 'Cliente Prueba' })).toBeInTheDocument()
    expect(screen.getByText('CP')).toBeInTheDocument()
    expect(
      screen.getByText('Tu correo no está verificado. Verifícalo para reservar y pagar.'),
    ).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'PREFERENCIAS' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Reenviar verificación' }))

    await waitFor(() => expect(authApi.resendVerification).toHaveBeenCalledTimes(1))
    expect(await screen.findByText('Correo de verificación reenviado')).toBeInTheDocument()
  })

  it('edita el perfil de cliente y muestra errores 422 del backend', async () => {
    renderPage(<ClientProfile />)

    expect(await screen.findByRole('heading', { name: 'Cliente Prueba' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /editar/i }))

    const dialog = await screen.findByRole('dialog')
    const nameInput = within(dialog).getByLabelText('Nombre de usuario')
    expect(nameInput).toHaveValue('Cliente')

    fireEvent.change(nameInput, { target: { value: 'Cliente Nuevo' } })
    profileApi.updateProfile.mockRejectedValueOnce(
      new ApiError(422, {
        message: 'Los datos proporcionados no son válidos.',
        code: 'VALIDATION_ERROR',
        errors: { email: ['Ya existe una cuenta con ese correo electrónico.'] },
      }),
    )

    fireEvent.click(within(dialog).getByRole('button', { name: 'GUARDAR CAMBIOS' }))

    expect(
      await within(dialog).findByText('Ya existe una cuenta con ese correo electrónico.'),
    ).toBeInTheDocument()
    expect(within(dialog).getByLabelText('Nombre de usuario')).toHaveValue('Cliente Nuevo')

    profileApi.updateProfile.mockResolvedValueOnce({
      ...baseProfile,
      name: 'Cliente Nuevo',
    })
    fireEvent.click(within(dialog).getByRole('button', { name: 'GUARDAR CAMBIOS' }))

    await waitFor(() =>
      expect(profileApi.updateProfile).toHaveBeenLastCalledWith(
        expect.objectContaining({ name: 'Cliente Nuevo' }),
      ),
    )
    expect(
      await screen.findByRole('heading', { name: 'Cliente Nuevo Prueba' }),
    ).toBeInTheDocument()
  })

  it('permite editar y limpiar campos opcionales del contrato', async () => {
    renderPage(<ClientProfile />)

    await screen.findByRole('heading', { name: 'Cliente Prueba' })
    fireEvent.click(screen.getByRole('button', { name: /editar/i }))
    const dialog = await screen.findByRole('dialog')

    expect(within(dialog).getByLabelText('Teléfono')).toHaveValue('600123123')
    expect(within(dialog).getByLabelText('Dirección')).toHaveValue('Calle Mayor 1')
    expect(within(dialog).getByLabelText('Ciudad')).toHaveValue('Madrid')
    expect(within(dialog).getByLabelText('Código postal')).toHaveValue('28001')
    expect(within(dialog).getByLabelText('Peso')).toHaveValue(65)

    fireEvent.change(within(dialog).getByLabelText('Teléfono'), { target: { value: '' } })
    fireEvent.change(within(dialog).getByLabelText('Dirección'), { target: { value: '' } })
    fireEvent.change(within(dialog).getByLabelText('Peso'), { target: { value: '' } })
    fireEvent.change(within(dialog).getByLabelText('Objetivo'), { target: { value: '' } })
    profileApi.updateProfile.mockResolvedValueOnce({
      ...baseProfile,
      phone: null,
      address: null,
      weight: null,
      goal: null,
    })
    fireEvent.click(within(dialog).getByRole('button', { name: 'GUARDAR CAMBIOS' }))

    await waitFor(() =>
      expect(profileApi.updateProfile).toHaveBeenLastCalledWith(
        expect.objectContaining({
          phone: null,
          address: null,
          weight: null,
          goal: null,
        }),
      ),
    )
  })

  it('muestra errores 422 en campos select, fecha, número y listas', async () => {
    renderPage(<ClientProfile />)

    await screen.findByRole('heading', { name: 'Cliente Prueba' })
    fireEvent.click(screen.getByRole('button', { name: /editar/i }))
    const dialog = await screen.findByRole('dialog')
    profileApi.updateProfile.mockRejectedValueOnce(
      new ApiError(422, {
        message: 'Los datos proporcionados no son válidos.',
        code: 'VALIDATION_ERROR',
        errors: {
          weight: ['Introduce un peso válido.'],
          birthDate: ['La fecha de nacimiento no es válida.'],
          skills: ['Añade al menos una habilidad válida.'],
        },
      }),
    )
    fireEvent.click(within(dialog).getByRole('button', { name: 'GUARDAR CAMBIOS' }))

    expect(await within(dialog).findByText('Introduce un peso válido.')).toBeInTheDocument()
    expect(within(dialog).getByText('La fecha de nacimiento no es válida.')).toBeInTheDocument()
    expect(within(dialog).getByText('Añade al menos una habilidad válida.')).toBeInTheDocument()
    expect(within(dialog).getByLabelText('Peso')).toHaveValue(65)
  })

  it('sube y elimina el avatar desde el perfil', async () => {
    profileApi.uploadAvatar.mockResolvedValue({
      avatarUrl: 'http://localhost:8000/storage/avatars/avatar.jpg',
    })
    profileApi.deleteAvatar.mockResolvedValue(undefined)
    renderPage(<ClientProfile />)

    await screen.findByRole('heading', { name: 'Cliente Prueba' })
    const input = document.querySelector('input[type="file"]') as HTMLInputElement
    const file = new File(['imagen'], 'avatar.jpg', { type: 'image/jpeg' })
    fireEvent.change(input, { target: { files: [file] } })

    await waitFor(() => expect(profileApi.uploadAvatar).toHaveBeenCalledWith(file))
    await waitFor(() =>
      expect(document.querySelector('img')).toHaveAttribute(
        'src',
        'http://localhost:8000/storage/avatars/avatar.jpg',
      ),
    )

    fireEvent.click(screen.getByRole('button', { name: 'Quitar foto de perfil' }))

    await waitFor(() => expect(profileApi.deleteAvatar).toHaveBeenCalledTimes(1))
    await waitFor(() => expect(screen.getByText('CP')).toBeInTheDocument())
  })

  it('muestra perfiles de administración, recepción, personal y mantenimiento', async () => {
    const adminProfile: UserSummary = {
      ...baseProfile,
      name: 'Laura',
      lastName: 'Admin',
      email: 'admin@stadio.test',
      role: 'admin',
      emailVerified: true,
      twoFactorEnabled: false,
    }
    profileApi.getProfile.mockResolvedValueOnce(adminProfile)
    const adminView = renderPage(<AdminProfile />, 'admin')

    expect(await screen.findByRole('heading', { name: 'Laura Admin' })).toBeInTheDocument()
    expect(screen.getByText('SEGURIDAD DE LA CUENTA')).toBeInTheDocument()
    expect(screen.getByText('Desactivada')).toBeInTheDocument()
    adminView.unmount()

    const receptionProfile: UserSummary = {
      ...adminProfile,
      name: 'Ana',
      lastName: 'Recepción',
      role: 'reception',
    }
    profileApi.getProfile.mockResolvedValueOnce(receptionProfile)
    const receptionView = renderPage(<AdminProfile />, 'reception')

    expect(await screen.findByText('DATOS DE RECEPCIÓN')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Ana Recepción' })).toBeInTheDocument()
    receptionView.unmount()

    const trainerProfile: UserSummary = {
      ...baseProfile,
      name: 'Marta',
      lastName: 'Entrenadora',
      email: 'marta@stadio.test',
      role: 'trainer',
      emailVerified: true,
    }
    profileApi.getProfile.mockResolvedValueOnce(trainerProfile)
    const trainerView = renderPage(<TrainerProfile />, 'trainer')

    expect(await screen.findByRole('heading', { name: 'Marta Entrenadora' })).toBeInTheDocument()
    expect(screen.getByText('Instructor de clases')).toBeInTheDocument()
    expect(screen.getAllByText('Fuerza').length).toBeGreaterThan(0)
    expect(screen.getAllByText('NSCA-CPT').length).toBeGreaterThan(0)
    trainerView.unmount()

    const maintenanceProfile: UserSummary = {
      ...baseProfile,
      name: 'Mario',
      lastName: 'Mantenimiento',
      role: 'maintenance',
      emailVerified: true,
    }
    profileApi.getProfile.mockResolvedValueOnce(maintenanceProfile)
    renderPage(<MaintenanceProfile />, 'maintenance')

    expect(await screen.findByText('DATOS DE MANTENIMIENTO')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Mario Mantenimiento' })).toBeInTheDocument()
  })
})
