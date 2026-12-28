import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '../api/client'
import { ToastProvider } from '../hooks/ToastProvider'
import { PasswordRecoveryPage } from './PasswordRecoveryPage'

const api = vi.hoisted(() => ({
  forgotPassword: vi.fn(),
  resetPassword: vi.fn(),
}))

vi.mock('../api/auth', () => ({
  forgotPassword: api.forgotPassword,
  resetPassword: api.resetPassword,
}))

function renderRecovery(initialEntry = '/reset-password') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <ToastProvider>
        <Routes>
          <Route path="/reset-password" element={<PasswordRecoveryPage />} />
          <Route path="/login" element={<p>Pantalla de login</p>} />
        </Routes>
      </ToastProvider>
    </MemoryRouter>,
  )
}

describe('PasswordRecoveryPage', () => {
  beforeEach(() => {
    api.forgotPassword.mockReset()
    api.resetPassword.mockReset()
  })

  it('solicita el enlace, valida el correo y muestra la confirmación genérica', async () => {
    api.forgotPassword.mockResolvedValue(undefined)
    renderRecovery()

    expect(screen.getByRole('heading', { name: 'Recuperar contraseña' })).toBeInTheDocument()
    expect(
      screen.getByText(
        'Introduce tu correo y te enviaremos un enlace para restablecer tu contraseña.',
      ),
    ).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('Correo electrónico'), {
      target: { value: 'no-es-un-correo' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'ENVIAR ENLACE DE RECUPERACIÓN' }))

    expect(api.forgotPassword).not.toHaveBeenCalled()
    expect(await screen.findByText('Introduce un correo válido.')).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('Correo electrónico'), {
      target: { value: 'cliente@stadio.test' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'ENVIAR ENLACE DE RECUPERACIÓN' }))

    await waitFor(() => expect(api.forgotPassword).toHaveBeenCalledWith('cliente@stadio.test'))
    expect(
      await screen.findByText(
        'Revisa tu bandeja de entrada y sigue el enlace para restablecer tu contraseña.',
      ),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'IR AL INICIO DE SESIÓN' })).toBeInTheDocument()
  })

  it('valida las contraseñas, restablece con el token y confirma el éxito', async () => {
    api.resetPassword.mockResolvedValue(undefined)
    renderRecovery('/reset-password?token=reset-123&email=cliente%40stadio.test')

    expect(screen.getByRole('heading', { name: 'Restablecer contraseña' })).toBeInTheDocument()
    expect(
      screen.getByText('Enlace verificado. Establece tu nueva contraseña.'),
    ).toBeInTheDocument()

    const passwordInput = screen.getByLabelText('Nueva contraseña')
    const confirmationInput = screen.getByLabelText('Confirmar contraseña')

    fireEvent.change(passwordInput, { target: { value: 'NuevaClave2' } })
    fireEvent.change(confirmationInput, { target: { value: 'OtraClave2' } })
    fireEvent.click(screen.getByRole('button', { name: 'CAMBIAR CONTRASEÑA' }))

    expect(api.resetPassword).not.toHaveBeenCalled()
    expect(await screen.findByText('Las contraseñas no coinciden.')).toBeInTheDocument()

    fireEvent.change(confirmationInput, { target: { value: 'NuevaClave2' } })
    fireEvent.click(screen.getByRole('button', { name: 'CAMBIAR CONTRASEÑA' }))

    await waitFor(() =>
      expect(api.resetPassword).toHaveBeenCalledWith({
        email: 'cliente@stadio.test',
        token: 'reset-123',
        password: 'NuevaClave2',
        passwordConfirmation: 'NuevaClave2',
      }),
    )

    expect(await screen.findByRole('heading', { name: 'Contraseña actualizada' })).toBeInTheDocument()
    expect(screen.getByText('Ya puedes iniciar sesión con tu nueva contraseña.')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'IR AL INICIO DE SESIÓN' }))

    expect(await screen.findByText('Pantalla de login')).toBeInTheDocument()
  })

  it('muestra errores 422 de token y contraseña devueltos por el backend', async () => {
    api.resetPassword.mockRejectedValue(
      new ApiError(422, {
        message: 'Los datos proporcionados no son válidos.',
        code: 'VALIDATION_ERROR',
        errors: {
          token: ['El enlace de restablecimiento no es válido o ha caducado.'],
          password: ['La contraseña no cumple la política de seguridad.'],
        },
      }),
    )
    renderRecovery('/reset-password?token=reset-caducado&email=cliente%40stadio.test')

    fireEvent.change(screen.getByLabelText('Nueva contraseña'), {
      target: { value: 'NuevaClave2' },
    })
    fireEvent.change(screen.getByLabelText('Confirmar contraseña'), {
      target: { value: 'NuevaClave2' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'CAMBIAR CONTRASEÑA' }))

    expect(
      await screen.findByText('La contraseña no cumple la política de seguridad.'),
    ).toBeInTheDocument()
    expect(
      screen.getByText('El enlace de restablecimiento no es válido o ha caducado.'),
    ).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Contraseña actualizada' })).not.toBeInTheDocument()
  })

  it('muestra un aviso cuando el enlace no incluye correo', () => {
    renderRecovery('/reset-password?token=reset-123')

    expect(
      screen.getByText('El enlace de recuperación no es válido o ha caducado.'),
    ).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'CAMBIAR CONTRASEÑA' })).not.toBeInTheDocument()
  })
})
