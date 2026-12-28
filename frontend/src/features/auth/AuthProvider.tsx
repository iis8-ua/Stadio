import { useCallback, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  getMe,
  isTwoFactorChallenge,
  login as loginRequest,
  logout as logoutRequest,
  switchActiveProfile as switchActiveProfileRequest,
  verifyTwoFactor as verifyTwoFactorRequest,
  type AuthLoginResponse,
  type AuthSession,
  type UserSummary,
} from '../../api/auth'
import { UNAUTHENTICATED_EVENT } from '../../api/client'
import { useToast } from '../../hooks/useToast'
import type { Role, TrainerProfile } from '../../types'
import { AuthContext, type AuthContextValue, type AuthUserSummary } from './authContext'

function mapUser(summary: UserSummary, sessionActiveProfile?: TrainerProfile | null): AuthUserSummary {
  const trainerProfiles = (summary.trainerProfiles ?? []) as TrainerProfile[]
  const activeProfile =
    (summary.activeProfile as TrainerProfile | undefined) ??
    sessionActiveProfile ??
    (summary.role === 'trainer' ? (trainerProfiles[0] ?? null) : null)

  return {
    id: summary.id,
    name: summary.name,
    email: summary.email,
    role: summary.role as Role,
    trainerProfiles,
    activeProfile,
    permissions: summary.permissions ?? [],
    twoFactorEnabled: summary.twoFactorEnabled ?? false,
    avatarUrl: summary.avatarUrl ?? null,
    clientId: summary.clientId ?? null,
    employeeId: summary.employeeId ?? null,
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUserSummary | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const navigate = useNavigate()
  const { notify } = useToast()

  useEffect(() => {
    let active = true

    getMe()
      .then((summary) => {
        if (active) setUser(mapUser(summary))
      })
      .catch(() => {
        if (active) setUser(null)
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    const handleUnauthenticated = (event: Event) => {
      if (!user) return

      const detail = (event as CustomEvent<{ message?: string }>).detail
      setUser(null)
      notify(
        detail?.message ?? 'La sesión ha expirado. Vuelve a iniciar sesión.',
        'warning',
      )
      navigate('/login', { replace: true, state: { sessionExpired: true } })
    }

    window.addEventListener(UNAUTHENTICATED_EVENT, handleUnauthenticated)

    return () => {
      window.removeEventListener(UNAUTHENTICATED_EVENT, handleUnauthenticated)
    }
  }, [user, notify, navigate])

  const login = useCallback(
    async (email: string, password: string): Promise<AuthLoginResponse> => {
      const result = await loginRequest(email, password)

      if (!isTwoFactorChallenge(result)) {
        setUser(mapUser(result.user, (result.activeProfile as TrainerProfile | null) ?? null))
      }

      return result
    },
    [],
  )

  const verifyTwoFactor = useCallback(
    async (challengeToken: string, code: string): Promise<AuthSession> => {
      const session = await verifyTwoFactorRequest(challengeToken, code)
      setUser(mapUser(session.user, (session.activeProfile as TrainerProfile | null) ?? null))
      return session
    },
    [],
  )

  const refresh = useCallback(async () => {
    const summary = await getMe()
    setUser(mapUser(summary))
  }, [])

  const logout = useCallback(async () => {
    await logoutRequest().catch(() => undefined)
    setUser(null)
    navigate('/login', { replace: true })
  }, [navigate])

  const setTrainerProfile = useCallback(async (profile: TrainerProfile) => {
    const session = await switchActiveProfileRequest(profile)
    setUser(
      mapUser(session.user, (session.activeProfile as TrainerProfile | null) ?? profile),
    )
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      role: user?.role ?? null,
      trainerProfile: user?.activeProfile ?? null,
      trainerProfiles: user?.trainerProfiles ?? [],
      permissions: user?.permissions ?? [],
      isLoading,
      refresh,
      login,
      verifyTwoFactor,
      logout,
      setTrainerProfile,
    }),
    [user, isLoading, refresh, login, verifyTwoFactor, logout, setTrainerProfile],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
