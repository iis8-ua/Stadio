import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '../api/client'
import { ToastProvider } from '../hooks/ToastProvider'
import { AccountActivationPage } from './AccountActivationPage'

const api = vi.hoisted(() => ({
  activateAccount: vi.fn(),
}))

vi.mock('../api/auth', () => ({
  activateAccount: api.activateAccount,
}))

function renderActivation(initialEntry = '/activate-account?token=token-123') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <ToastProvider>
        <Routes>
          <Route path="/activate-account" element={<AccountActivationPage />} />
          <Route path="/login" element={<p>Pantalla de login</p>} />
        </Routes>
      </ToastProvider>
    </MemoryRouter>,
  )
}

describe('AccountActivationPage', () => {
  beforeEach(() => {
    api.activateAccount.mockReset()
  })

  it('muestra el formulario de activación con el diseño del mockup y sin autorregistro', () => {
    renderActivation()

    expect(screen.getByRole('heading', { name: 'Activa tu cuenta' })).toBeInTheDocument()
    expect(screen.getByText('Establece tu contraseña para acceder a STADIO')).toBeInTheDocument()
    expect(screen.getByLabelText('Nueva contraseña')).toBeInTheDocument()
    expect(screen.getByLabelText('Confirmar contraseña')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'ACTIVAR CUENTA' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Cambiar tema' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Volver al inicio de sesión' })).toBeInTheDocument()
    expect(screen.queryByText(/crear cuenta|registr/i)).not.toBeInTheDocument()
  })

  it('valida la contraseña y la confirmación antes de llamar a la API', async () => {
    renderActivation()

    fireEvent.click(screen.getByRole('button', { name: 'ACTIVAR CUENTA' }))
    expect(api.activateAccount).not.toHaveBeenCalled()
    expect(await screen.findByText('Introduce una contraseña.')).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('Nueva contraseña'), {
      target: { value: 'Password1' },
    })
    fireEvent.change(screen.getByLabelText('Confirmar contraseña'), {
      target: { value: 'Password2' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'ACTIVAR CUENTA' }))

    expect(api.activateAccount).not.toHaveBeenCalled()
    expect(await screen.findByText('Las contraseñas no coinciden.')).toBeInTheDocument()
  })

  it('envía token y contraseña a la API y muestra confirmación de éxito', async () => {
    api.activateAccount.mockResolvedValue(undefined)
    renderActivation()

    fireEvent.change(screen.getByLabelText('Nueva contraseña'), {
      target: { value: 'Password1' },
    })
    fireEvent.change(screen.getByLabelText('Confirmar contraseña'), {
      target: { value: 'Password1' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'ACTIVAR CUENTA' }))

    await waitFor(() =>
      expect(api.activateAccount).toHaveBeenCalledWith({
        token: 'token-123',
        password: 'Password1',
        passwordConfirmation: 'Password1',
      }),
    )
    expect(await screen.findByRole('heading', { name: 'Cuenta activada' })).toBeInTheDocument()
    expect(screen.getByText('Tu cuenta ya está activa. Ya puedes iniciar sesión.')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'IR AL INICIO DE SESIÓN' }))

    expect(await screen.findByText('Pantalla de login')).toBeInTheDocument()
  })

  it('muestra los errores 422 devueltos por el backend', async () => {
    api.activateAccount.mockRejectedValue(
      new ApiError(422, {
        message: 'Los datos proporcionados no son válidos.',
        code: 'VALIDATION_ERROR',
        errors: {
          password: ['La contraseña debe tener al menos 8 caracteres.'],
          token: ['El enlace de activación no es válido o ha caducado.'],
        },
      }),
    )
    renderActivation()

    fireEvent.change(screen.getByLabelText('Nueva contraseña'), {
      target: { value: 'Password1' },
    })
    fireEvent.change(screen.getByLabelText('Confirmar contraseña'), {
      target: { value: 'Password1' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'ACTIVAR CUENTA' }))

    expect(
      await screen.findByText('El enlace de activación no es válido o ha caducado.'),
    ).toBeInTheDocument()
    expect(
      screen.getByText('La contraseña debe tener al menos 8 caracteres.'),
    ).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Cuenta activada' })).not.toBeInTheDocument()
  })

  it('muestra un aviso cuando el enlace no incluye token', () => {
    renderActivation('/activate-account')

    expect(
      screen.getByText('El enlace de activación no es válido o ha caducado.'),
    ).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'ACTIVAR CUENTA' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Volver al inicio de sesión' })).toBeInTheDocument()
  })
})
