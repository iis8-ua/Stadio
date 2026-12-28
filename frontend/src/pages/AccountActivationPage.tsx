import { useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Moon, Sun } from 'lucide-react'
import { activateAccount } from '../api/auth'
import { ApiError } from '../api/client'
import { Button } from '../components/Button'
import { Field, Input } from '../components/Input'
import { Logo } from '../components/Logo'
import { useTheme } from '../hooks/useTheme'
import { useToast } from '../hooks/useToast'

interface FieldErrors {
  password?: string
  confirmation?: string
  token?: string
}

function validatePassword(password: string, confirmation: string): FieldErrors {
  if (!password) {
    return { password: 'Introduce una contraseña.' }
  }

  if (password.length < 8) {
    return { password: 'La contraseña debe tener al menos 8 caracteres.' }
  }

  if (!/[a-z]/.test(password) || !/[A-Z]/.test(password)) {
    return { password: 'La contraseña debe incluir mayúsculas y minúsculas.' }
  }

  if (!/\d/.test(password)) {
    return { password: 'La contraseña debe incluir al menos un número.' }
  }

  if (password !== confirmation) {
    return { confirmation: 'Las contraseñas no coinciden.' }
  }

  return {}
}

export function AccountActivationPage() {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token')?.trim() ?? ''
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [errors, setErrors] = useState<FieldErrors>({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [activated, setActivated] = useState(false)
  const { isDark, toggleTheme } = useTheme()
  const { notify } = useToast()
  const navigate = useNavigate()

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()

    const validationErrors = validatePassword(password, confirmation)
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      return
    }

    setErrors({})
    setIsSubmitting(true)

    try {
      await activateAccount({
        token,
        password,
        passwordConfirmation: confirmation,
      })
      setActivated(true)
      notify('Cuenta activada correctamente')
    } catch (error) {
      if (error instanceof ApiError) {
        const serverErrors = error.errors ?? {}
        const nextErrors: FieldErrors = {
          password: serverErrors.password?.[0],
          confirmation: serverErrors.passwordConfirmation?.[0],
          token: serverErrors.token?.[0],
        }

        if (nextErrors.password || nextErrors.confirmation || nextErrors.token) {
          setErrors(nextErrors)
        } else {
          notify(error.message, 'error')
        }
      } else {
        notify('No se ha podido activar la cuenta. Inténtalo de nuevo.', 'error')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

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
        <div className="w-full max-w-md">
          <div className="flex justify-center mb-8">
            <Logo withText={false} size={120} />
          </div>

          {activated ? (
            <div className="space-y-4 text-center">
              <h1 className="text-2xl font-extrabold tracking-tight text-stadio-black dark:text-white">
                Cuenta activada
              </h1>
              <p className="text-sm text-stadio-gray dark:text-white/50">
                Tu cuenta ya está activa. Ya puedes iniciar sesión.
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
          ) : !token ? (
            <div className="space-y-4 text-center">
              <h1 className="text-2xl font-extrabold tracking-tight text-stadio-black dark:text-white">
                Activa tu cuenta
              </h1>
              <p
                role="alert"
                className="rounded-lg bg-red-50 px-4 py-3 text-sm font-medium text-stadio-red dark:bg-red-950/40 dark:text-red-300"
              >
                El enlace de activación no es válido o ha caducado.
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
          ) : (
            <>
              <h1 className="text-center text-2xl font-extrabold tracking-tight text-stadio-black dark:text-white">
                Activa tu cuenta
              </h1>
              <p className="mt-1 text-center text-sm text-stadio-gray dark:text-white/50">
                Establece tu contraseña para acceder a STADIO
              </p>

              <form onSubmit={handleSubmit} className="mt-8 space-y-4" noValidate>
                <Field label="Nueva contraseña">
                  <Input
                    type="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="••••••••"
                    autoComplete="new-password"
                    aria-invalid={Boolean(errors.password)}
                  />
                </Field>
                {errors.password && (
                  <p role="alert" className="text-xs font-medium text-stadio-red">
                    {errors.password}
                  </p>
                )}

                <Field label="Confirmar contraseña">
                  <Input
                    type="password"
                    value={confirmation}
                    onChange={(event) => setConfirmation(event.target.value)}
                    placeholder="••••••••"
                    autoComplete="new-password"
                    aria-invalid={Boolean(errors.confirmation)}
                  />
                </Field>
                {errors.confirmation && (
                  <p role="alert" className="text-xs font-medium text-stadio-red">
                    {errors.confirmation}
                  </p>
                )}

                {errors.token && (
                  <p role="alert" className="text-sm font-medium text-stadio-red">
                    {errors.token}
                  </p>
                )}

                <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
                  ACTIVAR CUENTA
                </Button>
              </form>

              <button
                type="button"
                onClick={() => navigate('/login')}
                className="mt-5 block w-full text-center text-sm font-semibold text-stadio-red hover:underline"
              >
                Volver al inicio de sesión
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
