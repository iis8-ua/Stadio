import { useCallback, useState } from 'react'
import { changePassword as requestChangePassword, type ChangePasswordRequest } from '../../api/auth'
import { ApiError } from '../../api/client'

export function useChangePassword() {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const clearError = useCallback(() => setError(null), [])

  const submit = useCallback(async (payload: ChangePasswordRequest): Promise<boolean> => {
    setIsSubmitting(true)
    setError(null)

    try {
      await requestChangePassword(payload)
      return true
    } catch (caught) {
      if (caught instanceof ApiError) {
        const serverErrors = caught.errors ?? {}
        setError(
          serverErrors.currentPassword?.[0] ??
            serverErrors.newPassword?.[0] ??
            serverErrors.newPasswordConfirmation?.[0] ??
            caught.message,
        )
      } else {
        setError('No se ha podido cambiar la contraseña. Inténtalo de nuevo.')
      }
      return false
    } finally {
      setIsSubmitting(false)
    }
  }, [])

  return { submit, isSubmitting, error, setError, clearError }
}
