import type { components } from './schema'
import { apiRequest } from './client'

export type AuthSession = components['schemas']['AuthSession']
export type UserSummary = components['schemas']['UserSummary']

/*Se encarga de hacer las llamadas a la API*/

export function login(email: string, password: string): Promise<AuthSession> {
  return apiRequest<AuthSession>('/auth/login', {
    method: 'POST',
    body: { email, password },
  })
}

export function getMe(): Promise<UserSummary> {
  return apiRequest<UserSummary>('/me')
}

export function logout(): Promise<void> {
  return apiRequest<void>('/auth/logout', { method: 'POST' })
}
