import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Activity,
  CalendarDays,
  ChevronRight,
  Dumbbell,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Moon,
  Sun,
  Trophy,
} from 'lucide-react'
import {
  forgotPassword,
  isTwoFactorChallenge,
  verifyTwoFactor as verifyTwoFactorRequest,
} from '../api/auth'
import { ApiError } from '../api/client'
import { Logo } from '../components/Logo'
import { Button } from '../components/Button'
import { Modal } from '../components/Modal'
import { Field, Input } from '../components/Input'
import { homeForRole, useAuth } from '../features/auth/authContext'
import {
  TRAINER_PROFILE_DESCRIPTIONS,
  TRAINER_PROFILE_LABELS,
} from '../features/trainer/trainerProfiles'
import type { TrainerProfile } from '../types'
import { useToast } from '../hooks/useToast'
import { useTheme } from '../hooks/useTheme'

const ROLE_ICONS: Record<TrainerProfile, typeof Dumbbell> = {
  personal: Dumbbell,
  class_instructor: CalendarDays,
  fitness_instructor: Activity,
  sports_monitor: Trophy,
}

export function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [remember, setRemember] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [twoFactorOpen, setTwoFactorOpen] = useState(false)
  const [twoFactorCode, setTwoFactorCode] = useState('')
  const [challengeToken, setChallengeToken] = useState('')
  const [twoFactorError, setTwoFactorError] = useState<string | null>(null)
  const [isVerifyingTwoFactor, setIsVerifyingTwoFactor] = useState(false)
  const [rolePicker, setRolePicker] = useState<{
    name: string
    roles: TrainerProfile[]
  } | null>(null)
  const [recoverOpen, setRecoverOpen] = useState(false)
  const [recoverStep, setRecoverStep] = useState<1 | 2>(1)
  const [recoverEmail, setRecoverEmail] = useState('')
  const [isSendingRecover, setIsSendingRecover] = useState(false)
  const { role, login, verifyTwoFactor, setTrainerProfile } = useAuth()
  const { notify } = useToast()
  const { isDark, toggleTheme } = useTheme()
  const navigate = useNavigate()

  useEffect(() => {
    if (role && rolePicker === null && !isSubmitting) {
      navigate(homeForRole(role), { replace: true })
    }
  }, [role, rolePicker, isSubmitting, navigate])

  const openRecover = () => {
    setRecoverEmail(email)
    setRecoverStep(1)
    setRecoverOpen(true)
  }

  const sendRecoverLink = async () => {
    const trimmedEmail = recoverEmail.trim()
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(trimmedEmail)) {
      notify('Introduce un correo válido', 'warning')
      return
    }

    setIsSendingRecover(true)

    try {
      await forgotPassword(trimmedEmail)
      setRecoverStep(2)
      notify('Te hemos enviado un enlace de recuperación a tu correo')
    } catch (error) {
      if (error instanceof ApiError) {
        notify(error.errors?.email?.[0] ?? error.message, 'error')
      } else {
        notify('No se ha podido enviar el enlace. Inténtalo de nuevo.', 'error')
      }
    } finally {
      setIsSendingRecover(false)
    }
  }

  const chooseRole = async (profile: TrainerProfile) => {
    if (!rolePicker) return

    try {
      await setTrainerProfile(profile)
      setRolePicker(null)
      navigate(homeForRole('trainer'), { replace: true })
    } catch {
      notify('No se ha podido cambiar el perfil activo.', 'error')
    }
  }

  const confirmTwoFactor = async () => {
    const code = twoFactorCode.trim()

    if (!code) {
      setTwoFactorError('Introduce el código de verificación')
      notify('Introduce el código de verificación', 'warning')
      return
    }

    if (!challengeToken) {
      setTwoFactorError('El desafío de verificación no es válido o ha caducado.')
      return
    }

    setIsVerifyingTwoFactor(true)
    setTwoFactorError(null)

    try {
      const verify =
        verifyTwoFactor ??
        ((token: string, verificationCode: string) =>
          verifyTwoFactorRequest(token, verificationCode))
      const session = await verify(challengeToken, code)
      setTwoFactorOpen(false)
      setChallengeToken('')
      setTwoFactorCode('')
      navigate(homeForRole(session.user.role), { replace: true })
    } catch (error) {
      let message = 'No se ha podido verificar el código. Inténtalo de nuevo.'

      if (error instanceof ApiError) {
        message =
          error.errors?.code?.[0] ??
          error.errors?.challengeToken?.[0] ??
          error.message
      }

      setTwoFactorError(message)
      notify(message, 'error')
    } finally {
      setIsVerifyingTwoFactor(false)
    }
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    const trimmedEmail = email.trim()
    if (!trimmedEmail) {
      notify('Introduce tu correo electrónico', 'warning')
      return
    }
    if (!password) {
      notify('Introduce tu contraseña', 'warning')
      return
    }

    setIsSubmitting(true)

    try {
      const result = await login(trimmedEmail, password)

      if (isTwoFactorChallenge(result)) {
        setChallengeToken(result.challengeToken)
        setTwoFactorCode('')
        setTwoFactorError(null)
        setTwoFactorOpen(true)
        return
      }

      const session = result
      const trainerProfiles = (session.user.trainerProfiles ?? []) as TrainerProfile[]

      if (
        session.user.role === 'trainer' &&
        trainerProfiles.length > 1 &&
        !session.user.activeProfile
      ) {
        setRolePicker({ name: session.user.name, roles: trainerProfiles })
        return
      }

      navigate(homeForRole(session.user.role), { replace: true })
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'No se ha podido iniciar sesión. Inténtalo de nuevo.'
      notify(message, 'error')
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
          <h1 className="text-center text-2xl font-extrabold tracking-tight text-stadio-black dark:text-white">
            Bienvenido de nuevo
          </h1>
          <p className="mt-1 text-center text-sm text-stadio-gray dark:text-white/50">
            Inicia sesión para continuar en STADIO
          </p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-4">
            <div>
              <label
                htmlFor="login-email"
                className="mb-1.5 block text-xs font-semibold text-stadio-gray-dark dark:text-white/60"
              >
                Email
              </label>
              <div className="relative">
                <Mail
                  size={18}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-stadio-gray"
                />
                <input
                  id="login-email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="tu@email.com"
                  className="w-full rounded-lg border border-gray-200 dark:border-white/15 bg-white dark:bg-white/5 py-2.5 pl-10 pr-3 text-sm text-stadio-black dark:text-white placeholder:text-stadio-gray focus:outline-none focus:ring-2 focus:ring-red-500/40"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="mb-1.5 block text-xs font-semibold text-stadio-gray-dark dark:text-white/60"
              >
                Contraseña
              </label>
              <div className="relative">
                <Lock
                  size={18}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-stadio-gray"
                />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-lg border border-gray-200 dark:border-white/15 bg-white dark:bg-white/5 py-2.5 pl-10 pr-10 text-sm text-stadio-black dark:text-white placeholder:text-stadio-gray focus:outline-none focus:ring-2 focus:ring-red-500/40"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-stadio-gray hover:text-stadio-gray-dark"
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-sm">
              <label className="flex cursor-pointer items-center gap-2 text-stadio-gray-dark dark:text-white/60">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(event) => setRemember(event.target.checked)}
                  className="h-4 w-4 rounded border-gray-300 text-stadio-red focus:ring-red-500"
                />
                Recordarme
              </label>
              <button
                type="button"
                onClick={openRecover}
                className="font-semibold text-stadio-red hover:underline"
              >
                ¿Has olvidado tu contraseña?
              </button>
            </div>

            <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
              INICIAR SESIÓN
            </Button>
          </form>
        </div>
      </div>

      <Modal
        open={rolePicker !== null}
        onClose={() => setRolePicker(null)}
        title="¿Con qué rol quieres entrar?"
      >
        {rolePicker && (
          <div className="space-y-3">
            <p className="text-sm text-stadio-gray dark:text-white/60">
              Has iniciado sesión como{' '}
              <strong className="text-stadio-black dark:text-white">{rolePicker.name}</strong>.
              Tienes varios roles disponibles.
            </p>
            <div className="space-y-2">
              {rolePicker.roles.map((profile) => {
                const Icon = ROLE_ICONS[profile]
                return (
                  <button
                    key={profile}
                    type="button"
                    onClick={() => {
                      void chooseRole(profile)
                    }}
                    className="flex w-full items-center gap-3 rounded-xl border border-gray-100 p-3 text-left transition-colors hover:border-stadio-red/50 dark:border-white/10"
                  >
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-stadio-red/10 text-stadio-red">
                      <Icon size={18} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-bold text-stadio-black dark:text-white">
                        {TRAINER_PROFILE_LABELS[profile]}
                      </span>
                      <span className="block text-xs text-stadio-gray dark:text-white/50">
                        {TRAINER_PROFILE_DESCRIPTIONS[profile]}
                      </span>
                    </span>
                    <ChevronRight size={16} className="text-stadio-gray" />
                  </button>
                )
              })}
            </div>
            <p className="text-xs text-stadio-gray dark:text-white/40">
              Podrás cambiar de rol más tarde desde la cabecera del portal.
            </p>
          </div>
        )}
      </Modal>

      <Modal
        open={twoFactorOpen}
        onClose={() => {
          setTwoFactorOpen(false)
          setTwoFactorError(null)
        }}
        title="Verificación en dos pasos"
      >
        <div className="space-y-3">
          <p className="text-sm text-stadio-gray dark:text-white/60">
            Introduce el código de tu app de autenticación para entrar como administrador.
          </p>
          <Field label="Código de verificación">
            <Input
              value={twoFactorCode}
              onChange={(event) => setTwoFactorCode(event.target.value)}
              placeholder="123456"
              autoComplete="one-time-code"
            />
          </Field>
          {twoFactorError && (
            <p role="alert" className="text-xs font-medium text-stadio-red">
              {twoFactorError}
            </p>
          )}
          <Button
            type="button"
            className="w-full"
            disabled={isVerifyingTwoFactor}
            onClick={() => {
              void confirmTwoFactor()
            }}
          >
            VERIFICAR Y ENTRAR
          </Button>
        </div>
      </Modal>

      <Modal
        open={recoverOpen}
        onClose={() => setRecoverOpen(false)}
        title="Recuperar contraseña"
      >
        {recoverStep === 1 ? (
          <div className="space-y-3">
            <p className="text-sm text-stadio-gray dark:text-white/60">
              Introduce tu correo y te enviaremos un enlace para restablecer tu contraseña.
            </p>
            <Field label="Correo electrónico">
              <Input
                type="email"
                value={recoverEmail}
                onChange={(event) => setRecoverEmail(event.target.value)}
                placeholder="tu@email.com"
              />
            </Field>
            <Button
              type="button"
              className="w-full"
              onClick={() => {
                void sendRecoverLink()
              }}
              disabled={isSendingRecover}
            >
              ENVIAR ENLACE DE RECUPERACIÓN
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-stadio-gray dark:text-white/60">
              Te hemos enviado un enlace de recuperación a tu correo
            </p>
            <p className="text-sm text-stadio-gray dark:text-white/60">
              Revisa tu bandeja de entrada y sigue el enlace para restablecer tu contraseña.
            </p>
            <Button type="button" className="w-full" onClick={() => setRecoverOpen(false)}>
              ENTENDIDO
            </Button>
          </div>
        )}
      </Modal>
    </div>
  )
}
