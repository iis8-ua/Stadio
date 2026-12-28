import { useCallback, useEffect, useState } from 'react'
import { ApiError } from '../../api/client'
import {
  getRolePermissions,
  updateRolePermissions,
  type RolePermissions,
} from '../../api/roles'
import {
  ROLE_METADATA,
  type RoleConfigId,
  type RolePermissionConfig,
} from './permissionsCatalog'

const ROLE_ORDER: RoleConfigId[] = [
  'admin',
  'reception',
  'maintenance',
  'trainer',
  'class_instructor',
  'fitness_instructor',
  'sports_monitor',
  'client',
]

function mapMatrix(matrix: RolePermissions[]): RolePermissionConfig[] {
  const byRole = new Map(matrix.map((item) => [item.role, item.permissions]))

  return ROLE_ORDER.filter((id) => byRole.has(id) && ROLE_METADATA[id]).map((id) => ({
    id,
    name: ROLE_METADATA[id].name,
    description: ROLE_METADATA[id].description,
    permissions: byRole.get(id) ?? [],
  }))
}

export function useRolePermissions() {
  const [roles, setRoles] = useState<RolePermissionConfig[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true

    getRolePermissions()
      .then((matrix) => {
        if (active) setRoles(mapMatrix(matrix))
      })
      .catch((caught) => {
        if (active) {
          setError(
            caught instanceof ApiError
              ? caught.message
              : 'No se han podido cargar los roles y permisos.',
          )
        }
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  const reload = useCallback(async () => {
    setIsLoading(true)
    setError(null)

    try {
      setRoles(mapMatrix(await getRolePermissions()))
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? caught.message
          : 'No se han podido cargar los roles y permisos.',
      )
    } finally {
      setIsLoading(false)
    }
  }, [])

  const saveRoles = useCallback(async (next: RolePermissionConfig[]) => {
    const saved = await updateRolePermissions({
      roles: next.map((role) => ({
        role: role.id,
        permissions: role.permissions,
      })),
    })
    const mapped = mapMatrix(saved)
    setRoles(mapped)
    return mapped
  }, [])

  return { roles, isLoading, error, reload, saveRoles }
}
