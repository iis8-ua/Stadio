import { useState } from 'react'
import type { FormEvent } from 'react'
import { Eye, EyeOff, Lock } from 'lucide-react'
import { useChangePassword } from '../features/profile/useChangePassword'
import { useToast } from '../hooks/useToast'
import { Button } from './Button'
import { Field, Input } from './Input'

function passesPasswordPolicy(password: string): boolean {
  return (
    password.length >= 8 &&
    /[a-z]/.test(password) &&
    /[A-Z]/.test(password) &&
    /\d/.test(password)
  )
}

export function ProfilePasswordSection() {
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const { submit, isSubmitting, error, setError, clearError } = useChangePassword()
  const { notify } = useToast()

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()

    if (!currentPassword) {
      setError('Introduce tu contraseña actual.')
      return
    }

    if (!newPassword || !confirmPassword) {
      setError('Rellena la nueva contraseña y su confirmación.')
      return
    }

    if (newPassword !== confirmPassword) {
      setError('Las dos contraseñas nuevas no coinciden.')
      return
    }

    if (!passesPasswordPolicy(newPassword)) {
      setError(
        'La contraseña debe tener al menos 8 caracteres, mayúsculas y minúsculas, al menos un número.',
      )
      return
    }

    clearError()

    const success = await submit({
      currentPassword,
      newPassword,
      newPasswordConfirmation: confirmPassword,
    })

    if (success) {
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setShowPassword(false)
      notify('Contraseña cambiada correctamente')
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-3 border-t border-gray-100 pt-4 dark:border-white/10"
      noValidate
    >
      <div className="flex items-center gap-2">
        <Lock size={17} className="text-stadio-red" />
        <p className="text-sm font-bold text-stadio-black dark:text-white">Cambiar contraseña</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Contraseña actual">
          <Input
            type={showPassword ? 'text' : 'password'}
            value={currentPassword}
            onChange={(event) => setCurrentPassword(event.target.value)}
            placeholder="••••••••"
            autoComplete="current-password"
          />
        </Field>
        <Field label="Nueva contraseña">
          <Input
            type={showPassword ? 'text' : 'password'}
            value={newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
            placeholder="••••••••"
            autoComplete="new-password"
          />
        </Field>
        <Field label="Confirmar nueva contraseña">
          <Input
            type={showPassword ? 'text' : 'password'}
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            placeholder="••••••••"
            autoComplete="new-password"
          />
        </Field>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setShowPassword((value) => !value)}
          className="inline-flex items-center gap-1.5 text-xs text-stadio-gray transition-colors hover:text-stadio-black dark:hover:text-white"
        >
          {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
          {showPassword ? 'Ocultar contraseñas' : 'Mostrar contraseñas'}
        </button>
        <Button variant="secondary" size="sm" type="submit" disabled={isSubmitting}>
          Cambiar contraseña
        </Button>
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-lg bg-red-50 p-2 text-xs font-semibold text-stadio-red dark:bg-red-950/30"
        >
          {error}
        </p>
      )}
    </form>
  )
}
