import type { components } from './schema'
import { apiRequest } from './client'

export type RolePermissions = components['schemas']['RolePermissions']
export type RolePermissionsUpdateRequest = components['schemas']['RolePermissionsUpdateRequest']

export function getRolePermissions(): Promise<RolePermissions[]> {
  return apiRequest<RolePermissions[]>('/settings/roles')
}

export function updateRolePermissions(
  payload: RolePermissionsUpdateRequest,
): Promise<RolePermissions[]> {
  return apiRequest<RolePermissions[]>('/settings/roles', {
    method: 'PUT',
    body: payload,
  })
}
