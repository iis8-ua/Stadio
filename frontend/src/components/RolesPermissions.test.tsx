import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '../api/client'
import { DEFAULT_ROLES } from '../features/settings/permissionsCatalog'
import { ToastProvider } from '../hooks/ToastProvider'
import { RolesPermissions } from './RolesPermissions'

function renderRoles(onSaveRole = vi.fn()) {
  return render(
    <ToastProvider>
      <RolesPermissions roles={DEFAULT_ROLES} onSaveRole={onSaveRole} />
    </ToastProvider>,
  )
}

describe('RolesPermissions', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('muestra la matriz completa del mockup sin conteos mock y bloquea administración', () => {
    renderRoles()

    for (const role of DEFAULT_ROLES) {
      expect(screen.getByText(role.name)).toBeInTheDocument()
    }
    expect(screen.getByText('44 permisos')).toBeInTheDocument()
    expect(screen.getByText('2 permisos')).toBeInTheDocument()
    expect(screen.queryByText(/usuarios/i)).not.toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: 'Editar permisos' })).toHaveLength(7)
  })

  it('edita permisos de un rol, guarda cambios y cierra el modal', async () => {
    const onSaveRole = vi.fn(async () => undefined)
    renderRoles(onSaveRole)

    fireEvent.click(screen.getAllByRole('button', { name: 'Editar permisos' })[0])

    expect(
      await screen.findByRole('heading', { name: 'Editar permisos · Recepción' }),
    ).toBeInTheDocument()
    const clientsPermission = screen.getByRole('button', { name: 'Consultar Clientes' })
    expect(clientsPermission).toHaveAttribute('aria-pressed', 'true')

    fireEvent.click(clientsPermission)
    expect(clientsPermission).toHaveAttribute('aria-pressed', 'false')

    fireEvent.click(screen.getByRole('button', { name: /guardar cambios/i }))

    await waitFor(() =>
      expect(onSaveRole).toHaveBeenCalledWith(
        'reception',
        expect.objectContaining({
          permissions: expect.not.arrayContaining(['clientes.ver']),
        }),
      ),
    )
    await waitFor(() => {
      expect(
        screen.queryByRole('heading', { name: 'Editar permisos · Recepción' }),
      ).not.toBeInTheDocument()
    })
  })

  it('cancela la edición sin guardar y permite restaurar valores por defecto', async () => {
    const onSaveRole = vi.fn(async () => undefined)
    renderRoles(onSaveRole)

    fireEvent.click(screen.getAllByRole('button', { name: 'Editar permisos' })[0])
    await screen.findByRole('heading', { name: 'Editar permisos · Recepción' })

    const clientsPermission = screen.getByRole('button', { name: 'Consultar Clientes' })
    fireEvent.click(clientsPermission)
    expect(clientsPermission).toHaveAttribute('aria-pressed', 'false')
    fireEvent.click(screen.getByRole('button', { name: /restaurar por defecto/i }))
    expect(clientsPermission).toHaveAttribute('aria-pressed', 'true')

    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))

    expect(onSaveRole).not.toHaveBeenCalled()
    expect(
      screen.queryByRole('heading', { name: 'Editar permisos · Recepción' }),
    ).not.toBeInTheDocument()
  })

  it('muestra los errores de la API y mantiene abierto el modal', async () => {
    const onSaveRole = vi.fn(async () => {
      throw new ApiError(422, {
        message: 'Los datos proporcionados no son válidos.',
        code: 'VALIDATION_ERROR',
        errors: { roles: ['El rol admin debe conservar todos los permisos críticos.'] },
      })
    })
    renderRoles(onSaveRole)

    fireEvent.click(screen.getAllByRole('button', { name: 'Editar permisos' })[0])
    await screen.findByRole('heading', { name: 'Editar permisos · Recepción' })
    fireEvent.click(screen.getByRole('button', { name: /guardar cambios/i }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'El rol admin debe conservar todos los permisos críticos.',
    )
    expect(
      screen.getByRole('heading', { name: 'Editar permisos · Recepción' }),
    ).toBeInTheDocument()
    expect(onSaveRole).toHaveBeenCalledTimes(1)
  })
})
