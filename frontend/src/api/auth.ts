import type { components } from './schema'
import type { TrainerProfile } from '../types'
import { apiRequest } from './client'

export type AuthSession = components['schemas']['AuthSession']
export type UserSummary = components['schemas']['UserSummary']
export type TwoFactorChallenge = components['schemas']['TwoFactorChallenge']
export type TwoFactorSetup = components['schemas']['TwoFactorSetup']
export type TwoFactorRecoveryCodes = components['schemas']['TwoFactorRecoveryCodes']
export type AuthLoginResponse = AuthSession | TwoFactorChallenge

/*Se encarga de hacer las llamadas a la API*/

export function isTwoFactorChallenge(response: AuthLoginResponse): response is TwoFactorChallenge {
  return 'challengeToken' in response
}

export function login(email: string, password: string): Promise<AuthLoginResponse> {
  return apiRequest<AuthLoginResponse>('/auth/login', {
    method: 'POST',
    body: { email, password },
  })
}

export function verifyTwoFactor(challengeToken: string, code: string): Promise<AuthSession> {
  return apiRequest<AuthSession>('/auth/2fa/verify', {
    method: 'POST',
    body: { challengeToken, code },
  })
}

export function setupTwoFactor(): Promise<TwoFactorSetup> {
  return apiRequest<TwoFactorSetup>('/me/2fa/setup', {
    method: 'POST',
  })
}

export function confirmTwoFactor(code: string): Promise<void> {
  return apiRequest<void>('/me/2fa/confirm', {
    method: 'POST',
    body: { code },
  })
}

export function disableTwoFactor(): Promise<void> {
  return apiRequest<void>('/me/2fa', {
    method: 'DELETE',
  })
}

export function regenerateRecoveryCodes(): Promise<TwoFactorRecoveryCodes> {
  return apiRequest<TwoFactorRecoveryCodes>('/me/2fa/recovery-codes', {
    method: 'POST',
  })
}

export function getMe(): Promise<UserSummary> {
  return apiRequest<UserSummary>('/me')
}

export function logout(): Promise<void> {
  return apiRequest<void>('/auth/logout', { method: 'POST' })
}

export function switchActiveProfile(profile: TrainerProfile): Promise<AuthSession> {
  return apiRequest<AuthSession>('/me/active-profile', {
    method: 'PATCH',
    body: { profile },
  })
}

export type ActivateAccountRequest = components['schemas']['ActivateAccountRequest']

export function activateAccount(payload: ActivateAccountRequest): Promise<void> {
  return apiRequest<void>('/auth/activate-account', {
    method: 'POST',
    body: payload,
  })
}

export function forgotPassword(email: string): Promise<void> {
  return apiRequest<void>('/auth/forgot-password', {
    method: 'POST',
    body: { email },
  })
}

export interface ResetPasswordPayload {
  email: string
  token: string
  password: string
  passwordConfirmation: string
}

export function resetPassword(payload: ResetPasswordPayload): Promise<void> {
  return apiRequest<void>('/auth/reset-password', {
    method: 'POST',
    body: payload,
  })
}

export type ChangePasswordRequest = components['schemas']['ChangePasswordRequest']

export function changePassword(payload: ChangePasswordRequest): Promise<void> {
  return apiRequest<void>('/me/password', {
    method: 'PUT',
    body: payload,
  })
}

export function verifyEmail(token: string): Promise<void> {
  return apiRequest<void>('/auth/verify-email', {
    method: 'POST',
    body: { token },
  })
}

export function resendVerification(): Promise<void> {
  return apiRequest<void>('/auth/resend-verification', {
    method: 'POST',
  })
}
