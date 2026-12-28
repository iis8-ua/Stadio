import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { UserSummary } from '../api/auth'
import { ApiError } from '../api/client'
import { AuthContext, type AuthContextValue } from '../features/auth/authContext'
import { ToastProvider } from '../hooks/ToastProvider'
import { SecuritySettings } from './SecuritySettings'

const api = vi.hoisted(() => ({
  setupTwoFactor: vi.fn(),
  confirmTwoFactor: vi.fn(),
  disableTwoFactor: vi.fn(),
  regenerateRecoveryCodes: vi.fn(),
}))

vi.mock('../api/auth', () => ({
  setupTwoFactor: api.setupTwoFactor,
  confirmTwoFactor: api.confirmTwoFactor,
  disableTwoFactor: api.disableTwoFactor,
  regenerateRecoveryCodes: api.regenerateRecoveryCodes,
}))

const baseSummary: UserSummary = {
  id: '1',
  email: 'admin@stadio.test',
  name: 'Admin Prueba',
  role: 'admin',
  trainerProfiles: [],
  permissions: [],
  emailVerified: true,
  twoFactorEnabled: false,
  avatarUrl: null,
  joinedAt: null,
}

function renderSecurity(options: { twoFactorEnabled?: boolean } = {}) {
  const refresh = vi.fn(async () => undefined)
  const authValue: AuthContextValue = {
    user: {
      id: baseSummary.id,
      name: baseSummary.name,
      email: baseSummary.email,
      role: 'admin',
      trainerProfiles: [],
      permissions: [],
      twoFactorEnabled: options.twoFactorEnabled ?? false,
    },
    role: 'admin',
    trainerProfile: null,
    trainerProfiles: [],
    permissions: [],
    isLoading: false,
    refresh,
    login: vi.fn(async () => {
      throw new Error('No usado')
    }),
    logout: vi.fn(),
    setTrainerProfile: vi.fn(),
  }

  render(
    <ToastProvider>
      <AuthContext.Provider value={authValue}>
        <SecuritySettings twoFactorEnabled={options.twoFactorEnabled ?? false} />
      </AuthContext.Provider>
    </ToastProvider>,
  )

  return { refresh }
}

describe('SecuritySettings 2FA', () => {
  beforeEach(() => {
    api.setupTwoFactor.mockReset()
    api.confirmTwoFactor.mockReset()
    api.disableTwoFactor.mockReset()
    api.regenerateRecoveryCodes.mockReset()
  })

  it('configura 2FA, muestra códigos de recuperación y confirma el código', async () => {
    api.setupTwoFactor.mockResolvedValue({
      secret: 'SECRETO123',
      otpauthUrl: 'otpauth://totp/STADIO:admin%40stadio.test?secret=SECRETO123',
      recoveryCodes: ['ABCD-EFGH', 'IJKL-MNOP'],
    })
    api.confirmTwoFactor.mockResolvedValue(undefined)
    const { refresh } = renderSecurity()

    expect(screen.getByText('Verificación desactivada')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('switch', { name: 'Verificación en dos pasos' }))

    await waitFor(() => expect(api.setupTwoFactor).toHaveBeenCalledTimes(1))
    expect(
      await screen.findByRole('heading', { name: 'Configurar verificación en dos pasos' }),
    ).toBeInTheDocument()
    expect(screen.getByText('SECRETO123')).toBeInTheDocument()
    expect(screen.getByText('ABCD-EFGH')).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('Código de verificación'), {
      target: { value: '123456' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'CONFIRMAR' }))

    await waitFor(() => expect(api.confirmTwoFactor).toHaveBeenCalledWith('123456'))
    expect(await screen.findByText('Verificación activa')).toBeInTheDocument()
    expect(refresh).toHaveBeenCalled()
    expect(await screen.findByRole('heading', { name: 'Códigos de recuperación' })).toBeInTheDocument()
    expect(screen.getByText('IJKL-MNOP')).toBeInTheDocument()
  })

  it('regenera códigos de recuperación reales e invalida los anteriores', async () => {
    api.regenerateRecoveryCodes.mockResolvedValue({
      recoveryCodes: ['NUEVO1-COD2', 'NUEVO3-COD4'],
    })
    renderSecurity({ twoFactorEnabled: true })

    fireEvent.click(screen.getByRole('button', { name: 'Generar nuevos' }))

    await waitFor(() => expect(api.regenerateRecoveryCodes).toHaveBeenCalledTimes(1))
    expect(await screen.findByRole('heading', { name: 'Códigos de recuperación' })).toBeInTheDocument()
    expect(screen.getByText('NUEVO1-COD2')).toBeInTheDocument()
    expect(screen.getByText('NUEVO3-COD4')).toBeInTheDocument()
  })

  it('muestra el error de confirmación sin activar 2FA', async () => {
    api.setupTwoFactor.mockResolvedValue({
      secret: 'SECRETO123',
      otpauthUrl: 'otpauth://totp/STADIO:admin%40stadio.test?secret=SECRETO123',
      recoveryCodes: ['ABCD-EFGH'],
    })
    api.confirmTwoFactor.mockRejectedValue(
      new ApiError(422, {
        message: 'Los datos proporcionados no son válidos.',
        code: 'VALIDATION_ERROR',
        errors: { code: ['El código de verificación no es correcto.'] },
      }),
    )
    renderSecurity()

    fireEvent.click(screen.getByRole('switch', { name: 'Verificación en dos pasos' }))
    await screen.findByRole('heading', { name: 'Configurar verificación en dos pasos' })
    fireEvent.change(screen.getByLabelText('Código de verificación'), {
      target: { value: '000000' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'CONFIRMAR' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'El código de verificación no es correcto.',
    )
    expect(
      screen.getByRole('heading', { name: 'Configurar verificación en dos pasos' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Verificación desactivada')).toBeInTheDocument()
  })

  it('impide desactivar 2FA cuando la política lo bloquea', async () => {
    api.disableTwoFactor.mockRejectedValue(
      new ApiError(403, {
        message: 'No tienes permiso para realizar esta acción.',
        code: 'FORBIDDEN',
      }),
    )
    renderSecurity({ twoFactorEnabled: true })

    fireEvent.click(screen.getByRole('switch', { name: 'Verificación en dos pasos' }))
    expect(
      await screen.findByRole('heading', { name: 'Desactivar verificación en dos pasos' }),
    ).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Desactivar' }))

    await waitFor(() => expect(api.disableTwoFactor).toHaveBeenCalledTimes(1))
    expect(
      await screen.findByText('No tienes permiso para realizar esta acción.'),
    ).toBeInTheDocument()
    expect(screen.getByText('Verificación activa')).toBeInTheDocument()
  })

  it('desactiva 2FA cuando la API lo permite', async () => {
    api.disableTwoFactor.mockResolvedValue(undefined)
    const { refresh } = renderSecurity({ twoFactorEnabled: true })

    fireEvent.click(screen.getByRole('switch', { name: 'Verificación en dos pasos' }))
    await screen.findByRole('heading', { name: 'Desactivar verificación en dos pasos' })
    fireEvent.click(screen.getByRole('button', { name: 'Desactivar' }))

    await waitFor(() => expect(api.disableTwoFactor).toHaveBeenCalledTimes(1))
    expect(await screen.findByText('Verificación desactivada')).toBeInTheDocument()
    expect(refresh).toHaveBeenCalled()
  })
})
