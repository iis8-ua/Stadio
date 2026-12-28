import { useCallback, useEffect, useState } from 'react'
import { ApiError } from '../../api/client'
import {
  getPreferences,
  updatePreferences,
  type Preferences,
} from '../../api/profile'

export interface ProfilePreferences {
  theme: 'light' | 'dark' | 'system'
  language: 'es' | 'en'
  weightUnit: 'kg' | 'lb'
  notifications: {
    email: boolean
    push: boolean
    inApp: boolean
  }
}

export const DEFAULT_PREFERENCES: ProfilePreferences = {
  theme: 'system',
  language: 'es',
  weightUnit: 'kg',
  notifications: {
    email: true,
    push: true,
    inApp: true,
  },
}

export function normalizePreferences(preferences?: Preferences | null): ProfilePreferences {
  return {
    theme: preferences?.theme ?? DEFAULT_PREFERENCES.theme,
    language: preferences?.language ?? DEFAULT_PREFERENCES.language,
    weightUnit: preferences?.weightUnit ?? DEFAULT_PREFERENCES.weightUnit,
    notifications: {
      email: preferences?.notifications?.email ?? DEFAULT_PREFERENCES.notifications.email,
      push: preferences?.notifications?.push ?? DEFAULT_PREFERENCES.notifications.push,
      inApp: preferences?.notifications?.inApp ?? DEFAULT_PREFERENCES.notifications.inApp,
    },
  }
}

export function usePreferences() {
  const [preferences, setPreferences] = useState<ProfilePreferences>(DEFAULT_PREFERENCES)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const reload = useCallback(async () => {
    setIsLoading(true)
    setError(null)

    try {
      setPreferences(normalizePreferences(await getPreferences()))
    } catch (caught) {
      setError(
        caught instanceof ApiError ? caught.message : 'No se han podido cargar las preferencias.',
      )
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true

    getPreferences()
      .then((data) => {
        if (active) setPreferences(normalizePreferences(data))
      })
      .catch((caught) => {
        if (active) {
          setError(
            caught instanceof ApiError ? caught.message : 'No se han podido cargar las preferencias.',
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

  const savePreferences = useCallback(async (next: ProfilePreferences) => {
    const saved = await updatePreferences(next)
    const normalized = normalizePreferences(saved)
    setPreferences(normalized)
    return normalized
  }, [])

  return { preferences, isLoading, error, reload, savePreferences }
}
