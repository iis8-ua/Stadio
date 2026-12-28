import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '../../api/client'
import { DEFAULT_ROLES } from '../../features/settings/permissionsCatalog'
import { ToastProvider } from '../../hooks/ToastProvider'
import { AdminSettings } from './AdminSettings'

const api = vi.hoisted(() => ({
  getRolePermissions: vi.fn(),
  updateRolePermissions: vi.fn(),
}))

vi.mock('../../api/roles', () => ({
  getRolePermissions: api.getRolePermissions,
  updateRolePermissions: api.updateRolePermissions,
}))

const matrix = DEFAULT_ROLES.map((role) => ({
  role: role.id,
  permissions: [...role.permissions],
}))

function renderSettings() {
  return render(
    <ToastProvider>
      <AdminSettings />
    </ToastProvider>,
  )
}

describe('AdminSettings', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/admin/settings')
    api.getRolePermissions.mockReset()
    api.updateRolePermissions.mockReset()
    api.getRolePermissions.mockResolvedValue(matrix)
    api.updateRolePermissions.mockImplementation(async (payload: { roles: typeof matrix }) => payload.roles)
  })

  it('muestra las pestañas y la sección de seguridad de esta spec', async () => {
    renderSettings()

    expect(screen.getByRole('heading', { name: 'Configuración' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'SEGURIDAD' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    expect(screen.getByRole('tab', { name: 'ROLES Y PERMISOS' })).toBeInTheDocument()
    expect(screen.getByRole('switch', { name: 'Verificación en dos pasos' })).toBeInTheDocument()
    await waitFor(() => expect(api.getRolePermissions).toHaveBeenCalledTimes(1))
  })

  it('carga la matriz real y guarda cambios desde la pestaña de roles', async () => {
    renderSettings()

    fireEvent.click(screen.getByRole('tab', { name: 'ROLES Y PERMISOS' }))

    expect(
      await screen.findByText('Perfiles disponibles y acciones autorizadas por módulo'),
    ).toBeInTheDocument()
    expect(screen.getByText('Administrador')).toBeInTheDocument()

    fireEvent.click(screen.getAllByRole('button', { name: 'Editar permisos' })[0])
    await screen.findByRole('heading', { name: 'Editar permisos · Recepción' })
    fireEvent.click(screen.getByRole('button', { name: 'Consultar Clientes' }))
    fireEvent.click(screen.getByRole('button', { name: /guardar cambios/i }))

    await waitFor(() => expect(api.updateRolePermissions).toHaveBeenCalledTimes(1))
    const payload = api.updateRolePermissions.mock.calls[0][0]
    const reception = payload.roles.find((role: { role: string }) => role.role === 'reception')
    expect(reception.permissions).not.toContain('clientes.ver')
  })

  it('muestra error de carga de roles y permite reintentar', async () => {
    api.getRolePermissions
      .mockRejectedValueOnce(new ApiError(500, { message: 'Error interno del servidor.' }))
      .mockResolvedValueOnce(matrix)
    renderSettings()

    fireEvent.click(screen.getByRole('tab', { name: 'ROLES Y PERMISOS' }))

    expect(await screen.findByText('Error interno del servidor.')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /reintentar/i }))

    expect(
      await screen.findByText('Perfiles disponibles y acciones autorizadas por módulo'),
    ).toBeInTheDocument()
  })
})
