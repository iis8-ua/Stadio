import { useCallback, useEffect, useState } from 'react'
import { ApiError } from '../../api/client'
import {
  getProfile,
  updateProfile,
  type ProfileUpdateRequest,
  type UserSummary,
} from '../../api/profile'

export function useProfile() {
  const [profile, setProfile] = useState<UserSummary | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)

  useEffect(() => {
    let active = true

    getProfile()
      .then((data) => {
        if (active) setProfile(data)
      })
      .catch((error) => {
        if (active) {
          setLoadError(
            error instanceof ApiError ? error.message : 'No se ha podido cargar el perfil.',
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
    setLoadError(null)

    try {
      const data = await getProfile()
      setProfile(data)
    } catch (error) {
      setLoadError(
        error instanceof ApiError ? error.message : 'No se ha podido cargar el perfil.',
      )
    } finally {
      setIsLoading(false)
    }
  }, [])

  const saveProfile = useCallback(async (payload: ProfileUpdateRequest) => {
    const updated = await updateProfile(payload)
    setProfile(updated)
    return updated
  }, [])

  const setAvatarUrl = useCallback((avatarUrl: string | null) => {
    setProfile((current) => (current ? { ...current, avatarUrl } : current))
  }, [])

  return {
    profile,
    setProfile,
    isLoading,
    loadError,
    reload,
    saveProfile,
    setAvatarUrl,
  }
}
