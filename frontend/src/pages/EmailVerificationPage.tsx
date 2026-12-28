import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { MailCheck, Moon, Sun } from 'lucide-react'
import { verifyEmail } from '../api/auth'
import { ApiError } from '../api/client'
import { Button } from '../components/Button'
import { Logo } from '../components/Logo'
import { useTheme } from '../hooks/useTheme'

type VerificationState = 'loading' | 'success' | 'error'

export function EmailVerificationPage() {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token')?.trim() ?? ''
  const [state, setState] = useState<VerificationState>(token ? 'loading' : 'error')
  const [message, setMessage] = useState(
    token ? '' : 'El enlace de verificación no es válido o ha caducado.',
  )
  const { isDark, toggleTheme } = useTheme()
  const navigate = useNavigate()

  useEffect(() => {
    if (!token) return

    let active = true

    verifyEmail(token)
      .then(() => {
        if (active) setState('success')
      })
      .catch((error) => {
        if (!active) return
        setMessage(
          error instanceof ApiError
            ? (error.errors?.token?.[0] ??
                'El enlace de verificación no es válido o ha caducado.')
            : 'No se ha podido verificar el correo. Inténtalo de nuevo.',
        )
        setState('error')
      })

    return () => {
      active = false
    }
  }, [token])

  return (
    <div className="min-h-screen bg-stadio-gray-light dark:bg-stadio-black relative flex">
      <button
        type="button"
        onClick={toggleTheme}
        className="absolute right-4 top-4 rounded-lg p-2 text-stadio-gray-dark dark:text-white/70 hover:bg-white/60 dark:hover:bg-white/10"
        aria-label="Cambiar tema"
      >
        {isDark ? <Sun size={20} /> : <Moon size={20} />}
      </button>

      <div className="flex w-full items-center justify-center px-4 py-10">
        <div className="w-full max-w-md text-center">
          <div className="flex justify-center mb-8">
            <Logo withText={false} size={120} />
          </div>

          {state === 'loading' && (
            <div className="space-y-3">
              <MailCheck size={40} className="mx-auto text-stadio-red" />
              <h1 className="text-2xl font-extrabold tracking-tight text-stadio-black dark:text-white">
                Verificando tu correo
              </h1>
              <p className="text-sm text-stadio-gray dark:text-white/50">
                Estamos comprobando el enlace de verificación.
              </p>
            </div>
          )}

          {state === 'success' && (
            <div className="space-y-4">
              <h1 className="text-2xl font-extrabold tracking-tight text-stadio-black dark:text-white">
                Correo verificado
              </h1>
              <p className="text-sm text-stadio-gray dark:text-white/50">
                Tu correo electrónico se ha verificado correctamente.
              </p>
              <Button
                type="button"
                size="lg"
                className="w-full"
                onClick={() => navigate('/login', { replace: true })}
              >
                IR AL INICIO DE SESIÓN
              </Button>
            </div>
          )}

          {state === 'error' && (
            <div className="space-y-4">
              <h1 className="text-2xl font-extrabold tracking-tight text-stadio-black dark:text-white">
                Verificación de correo
              </h1>
              <p
                role="alert"
                className="rounded-lg bg-red-50 px-4 py-3 text-sm font-medium text-stadio-red dark:bg-red-950/40 dark:text-red-300"
              >
                {message}
              </p>
              <Button
                type="button"
                size="lg"
                className="w-full"
                onClick={() => navigate('/login', { replace: true })}
              >
                Volver al inicio de sesión
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
