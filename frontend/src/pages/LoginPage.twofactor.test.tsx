import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '../api/client'
import { AuthContext, type AuthContextValue } from '../features/auth/authContext'
import { ToastProvider } from '../hooks/ToastProvider'
import { LoginPage } from './LoginPage'

const loginMock = vi.fn()
const verifyTwoFactorMock = vi.fn()

function renderLogin() {
  const authValue: AuthContextValue = {
    user: null,
    role: null,
    trainerProfile: null,
    trainerProfiles: [],
    permissions: [],
    login: loginMock,
    verifyTwoFactor: verifyTwoFactorMock,
    logout: vi.fn(),
    setTrainerProfile: vi.fn(),
  }

  return render(
    <MemoryRouter initialEntries={['/login']}>
      <AuthContext.Provider value={authValue}>
        <ToastProvider>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/admin/dashboard" element={<p>Panel administración</p>} />
          </Routes>
        </ToastProvider>
      </AuthContext.Provider>
    </MemoryRouter>,
  )
}

async function submitCredentials() {
  fireEvent.change(screen.getByLabelText('Email'), {
    target: { value: 'admin@stadio.test' },
  })
  fireEvent.change(screen.getByLabelText('Contraseña'), {
    target: { value: 'Password1' },
  })
  fireEvent.click(screen.getByRole('button', { name: 'INICIAR SESIÓN' }))
}

describe('LoginPage 2FA', () => {
  beforeEach(() => {
    loginMock.mockReset()
    verifyTwoFactorMock.mockReset()
  })

  it('muestra el modal 2FA tras el desafío y completa el acceso con el código', async () => {
    loginMock.mockResolvedValue({
      challengeToken: 'challenge-123',
      expiresAt: '2026-12-28T10:10:00Z',
      methods: ['totp', 'recovery_code'],
    })
    verifyTwoFactorMock.mockResolvedValue({
      user: {
        id: '1',
        email: 'admin@stadio.test',
        name: 'Admin Prueba',
        role: 'admin',
        trainerProfiles: [],
        emailVerified: true,
        twoFactorEnabled: true,
      },
      activeProfile: undefined,
      token: null,
    })

    renderLogin()
    await submitCredentials()

    expect(
      await screen.findByRole('heading', { name: 'Verificación en dos pasos' }),
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        'Introduce el código de tu app de autenticación para entrar como administrador.',
      ),
    ).toBeInTheDocument()
    expect(loginMock).toHaveBeenCalledWith('admin@stadio.test', 'Password1')

    fireEvent.change(screen.getByLabelText('Código de verificación'), {
      target: { value: '123456' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'VERIFICAR Y ENTRAR' }))

    await waitFor(() =>
      expect(verifyTwoFactorMock).toHaveBeenCalledWith('challenge-123', '123456'),
    )
    expect(await screen.findByText('Panel administración')).toBeInTheDocument()
  })

  it('valida el código vacío y muestra errores del backend sin cerrar el modal', async () => {
    loginMock.mockResolvedValue({
      challengeToken: 'challenge-123',
      expiresAt: '2026-12-28T10:10:00Z',
    })
    verifyTwoFactorMock.mockRejectedValue(
      new ApiError(422, {
        message: 'Los datos proporcionados no son válidos.',
        code: 'VALIDATION_ERROR',
        errors: { code: ['El código de verificación no es correcto.'] },
      }),
    )

    renderLogin()
    await submitCredentials()
    await screen.findByRole('heading', { name: 'Verificación en dos pasos' })

    fireEvent.click(screen.getByRole('button', { name: 'VERIFICAR Y ENTRAR' }))
    expect(verifyTwoFactorMock).not.toHaveBeenCalled()
    expect(screen.getByRole('alert')).toHaveTextContent('Introduce el código de verificación')

    fireEvent.change(screen.getByLabelText('Código de verificación'), {
      target: { value: '000000' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'VERIFICAR Y ENTRAR' }))

    await waitFor(() =>
      expect(verifyTwoFactorMock).toHaveBeenCalledWith('challenge-123', '000000'),
    )
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'El código de verificación no es correcto.',
    )
    expect(screen.getByRole('heading', { name: 'Verificación en dos pasos' })).toBeInTheDocument()
    expect(screen.queryByText('Panel administración')).not.toBeInTheDocument()
  })
})
