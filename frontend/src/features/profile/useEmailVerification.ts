import { useCallback, useState } from 'react'
import { resendVerification as resendVerificationRequest } from '../../api/auth'

export function useEmailVerification() {
  const [isSending, setIsSending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const resend = useCallback(async () => {
    setIsSending(true)
    setError(null)

    try {
      await resendVerificationRequest()
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : 'No se ha podido reenviar la verificación.',
      )
      throw caught
    } finally {
      setIsSending(false)
    }
  }, [])

  return { resendVerification: resend, isSending, error }
}
