import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '../api/client'
import { ToastProvider } from '../hooks/ToastProvider'
import { ProfilePasswordSection } from './ProfilePasswordSection'

const api = vi.hoisted(() => ({
  changePassword: vi.fn(),
}))

vi.mock('../api/auth', () => ({
  changePassword: api.changePassword,
}))

function renderSection() {
  return render(
    <ToastProvider>
      <ProfilePasswordSection />
    </ToastProvider>,
  )
}

describe('ProfilePasswordSection', () => {
  beforeEach(() => {
    api.changePassword.mockReset()
  })

  it('muestra los campos del mockup y permite alternar su visibilidad', () => {
    renderSection()

    expect(screen.getByRole('button', { name: 'Cambiar contraseña' })).toBeInTheDocument()
    expect(screen.getByLabelText('Contraseña actual')).toHaveAttribute('type', 'password')
    expect(screen.getByLabelText('Nueva contraseña')).toHaveAttribute('type', 'password')
    expect(screen.getByLabelText('Confirmar nueva contraseña')).toHaveAttribute('type', 'password')
    expect(screen.getByRole('button', { name: 'Mostrar contraseñas' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Mostrar contraseñas' }))

    expect(screen.getByLabelText('Contraseña actual')).toHaveAttribute('type', 'text')
    expect(screen.getByLabelText('Nueva contraseña')).toHaveAttribute('type', 'text')
    expect(screen.getByLabelText('Confirmar nueva contraseña')).toHaveAttribute('type', 'text')
    expect(screen.getByRole('button', { name: 'Ocultar contraseñas' })).toBeInTheDocument()
  })

  it('valida campos vacíos, confirmación y política antes de llamar a la API', async () => {
    renderSection()

    const submit = screen.getByRole('button', { name: 'Cambiar contraseña' })
    fireEvent.click(submit)
    expect(api.changePassword).not.toHaveBeenCalled()
    expect(await screen.findByText('Introduce tu contraseña actual.')).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('Contraseña actual'), {
      target: { value: 'Password1' },
    })
    fireEvent.click(submit)
    expect(api.changePassword).not.toHaveBeenCalled()
    expect(
      await screen.findByText('Rellena la nueva contraseña y su confirmación.'),
    ).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('Nueva contraseña'), {
      target: { value: 'NuevaClave2' },
    })
    fireEvent.change(screen.getByLabelText('Confirmar nueva contraseña'), {
      target: { value: 'OtraClave2' },
    })
    fireEvent.click(submit)
    expect(api.changePassword).not.toHaveBeenCalled()
    expect(await screen.findByText('Las dos contraseñas nuevas no coinciden.')).toBeInTheDocument()

    api.changePassword.mockRejectedValueOnce(
      new ApiError(422, {
        message: 'Los datos proporcionados no son válidos.',
        code: 'VALIDATION_ERROR',
        errors: { newPassword: ['La contraseña debe tener al menos 8 caracteres.'] },
      }),
    )
    fireEvent.change(screen.getByLabelText('Nueva contraseña'), {
      target: { value: 'debil' },
    })
    fireEvent.change(screen.getByLabelText('Confirmar nueva contraseña'), {
      target: { value: 'debil' },
    })
    fireEvent.click(submit)
    await waitFor(() =>
      expect(api.changePassword).toHaveBeenCalledWith({
        currentPassword: 'Password1',
        newPassword: 'debil',
        newPasswordConfirmation: 'debil',
      }),
    )
    expect(
      await screen.findByText('La contraseña debe tener al menos 8 caracteres.'),
    ).toBeInTheDocument()
  })

  it('muestra el error 422 del backend cuando la contraseña actual no es correcta', async () => {
    api.changePassword.mockRejectedValue(
      new ApiError(422, {
        message: 'Los datos proporcionados no son válidos.',
        code: 'VALIDATION_ERROR',
        errors: { currentPassword: ['La contraseña actual no es correcta.'] },
      }),
    )
    renderSection()

    fireEvent.change(screen.getByLabelText('Contraseña actual'), {
      target: { value: 'Incorrecta1' },
    })
    fireEvent.change(screen.getByLabelText('Nueva contraseña'), {
      target: { value: 'NuevaClave2' },
    })
    fireEvent.change(screen.getByLabelText('Confirmar nueva contraseña'), {
      target: { value: 'NuevaClave2' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Cambiar contraseña' }))

    expect(await screen.findByText('La contraseña actual no es correcta.')).toBeInTheDocument()
    expect(screen.getByLabelText('Contraseña actual')).toHaveValue('Incorrecta1')
  })

  it('cambia la contraseña, limpia el formulario y muestra confirmación', async () => {
    api.changePassword.mockResolvedValue(undefined)
    renderSection()

    fireEvent.change(screen.getByLabelText('Contraseña actual'), {
      target: { value: 'Password1' },
    })
    fireEvent.change(screen.getByLabelText('Nueva contraseña'), {
      target: { value: 'NuevaClave2' },
    })
    fireEvent.change(screen.getByLabelText('Confirmar nueva contraseña'), {
      target: { value: 'NuevaClave2' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Cambiar contraseña' }))

    await waitFor(() =>
      expect(api.changePassword).toHaveBeenCalledWith({
        currentPassword: 'Password1',
        newPassword: 'NuevaClave2',
        newPasswordConfirmation: 'NuevaClave2',
      }),
    )
    expect(screen.getByLabelText('Contraseña actual')).toHaveValue('')
    expect(screen.getByLabelText('Nueva contraseña')).toHaveValue('')
    expect(screen.getByLabelText('Confirmar nueva contraseña')).toHaveValue('')
    expect(await screen.findByText('Contraseña cambiada correctamente')).toBeInTheDocument()
  })
})
