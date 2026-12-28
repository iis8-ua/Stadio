import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '../api/client'
import { EmailVerificationPage } from './EmailVerificationPage'

const api = vi.hoisted(() => ({
  verifyEmail: vi.fn(),
}))

vi.mock('../api/auth', () => ({
  verifyEmail: api.verifyEmail,
}))

function renderVerification(initialEntry: string) {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path="/verify-email" element={<EmailVerificationPage />} />
        <Route path="/login" element={<p>Pantalla de login</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('EmailVerificationPage', () => {
  beforeEach(() => {
    api.verifyEmail.mockReset()
  })

  it('verifica el enlace válido y permite volver al inicio de sesión', async () => {
    api.verifyEmail.mockResolvedValue(undefined)
    renderVerification('/verify-email?token=token-valido')

    expect(await screen.findByRole('heading', { name: 'Correo verificado' })).toBeInTheDocument()
    expect(screen.getByText('Tu correo electrónico se ha verificado correctamente.')).toBeInTheDocument()
    expect(api.verifyEmail).toHaveBeenCalledWith('token-valido')

    fireEvent.click(screen.getByRole('button', { name: 'IR AL INICIO DE SESIÓN' }))

    expect(await screen.findByText('Pantalla de login')).toBeInTheDocument()
  })

  it('muestra error cuando el enlace está caducado o es inválido', async () => {
    api.verifyEmail.mockRejectedValue(
      new ApiError(422, {
        message: 'Los datos proporcionados no son válidos.',
        code: 'VALIDATION_ERROR',
        errors: { token: ['El enlace de verificación no es válido o ha caducado.'] },
      }),
    )
    renderVerification('/verify-email?token=token-caducado')

    expect(
      await screen.findByText('El enlace de verificación no es válido o ha caducado.'),
    ).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Correo verificado' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Volver al inicio de sesión' })).toBeInTheDocument()
  })

  it('muestra error si falta el token sin llamar a la API', async () => {
    renderVerification('/verify-email')

    expect(
      await screen.findByText('El enlace de verificación no es válido o ha caducado.'),
    ).toBeInTheDocument()
    await waitFor(() => expect(api.verifyEmail).not.toHaveBeenCalled())
  })
})
