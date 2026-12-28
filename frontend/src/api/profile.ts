import type { components } from './schema'
import { apiRequest } from './client'

export type UserSummary = components['schemas']['UserSummary']
export type ProfileUpdateRequest = components['schemas']['ProfileUpdateRequest']
export type Preferences = components['schemas']['Preferences']
export type AvatarResponse = components['schemas']['AvatarResponse']

export function getProfile(): Promise<UserSummary> {
  return apiRequest<UserSummary>('/me')
}

export function updateProfile(payload: ProfileUpdateRequest): Promise<UserSummary> {
  return apiRequest<UserSummary>('/me', {
    method: 'PATCH',
    body: payload,
  })
}

export function getPreferences(): Promise<Preferences> {
  return apiRequest<Preferences>('/me/preferences')
}

export function updatePreferences(payload: Preferences): Promise<Preferences> {
  return apiRequest<Preferences>('/me/preferences', {
    method: 'PATCH',
    body: payload,
  })
}

export function uploadAvatar(file: File): Promise<AvatarResponse> {
  const body = new FormData()
  body.append('file', file)
  return apiRequest<AvatarResponse>('/me/avatar', {
    method: 'POST',
    body,
  })
}

export function deleteAvatar(): Promise<void> {
  return apiRequest<void>('/me/avatar', {
    method: 'DELETE',
  })
}
