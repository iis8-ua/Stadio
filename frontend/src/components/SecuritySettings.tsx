import { useState } from 'react'
import { Copy, Fingerprint, Save, ShieldCheck } from 'lucide-react'
import {
  confirmTwoFactor,
  disableTwoFactor,
  regenerateRecoveryCodes,
  setupTwoFactor,
  type TwoFactorSetup,
} from '../api/auth'
import { ApiError } from '../api/client'
import { useAuth } from '../features/auth/authContext'
import { useToast } from '../hooks/useToast'
import { Badge } from './Badge'
import { Button } from './Button'
import { Card, CardBody, CardHeader } from './Card'
import { Confirmation } from './Confirmation'
import { Field, Input, Select } from './Input'
import { Modal } from './Modal'
import { ToggleSwitch } from './ToggleSwitch'

export interface PasswordPolicy {
  minLength: number
  requireMixedCase: boolean
  requireNumbers: boolean
  requireSymbols: boolean
}

interface SecuritySettingsProps {
  twoFactorEnabled?: boolean
  passwordPolicy?: PasswordPolicy
  autoLogoutMinutes?: number
  onSavePolicy?: (policy: PasswordPolicy, autoLogoutMinutes: number) => void | Promise<void>
}

const DEFAULT_POLICY: PasswordPolicy = {
  minLength: 8,
  requireMixedCase: true,
  requireNumbers: true,
  requireSymbols: false,
}

export function SecuritySettings({
  twoFactorEnabled,
  passwordPolicy = DEFAULT_POLICY,
  autoLogoutMinutes = 30,
  onSavePolicy,
}: SecuritySettingsProps) {
  const { notify } = useToast()
  const { user, refresh } = useAuth()
  const [enabled, setEnabled] = useState(
    twoFactorEnabled ?? user?.twoFactorEnabled ?? false,
  )
  const [policy, setPolicy] = useState<PasswordPolicy>({ ...passwordPolicy })
  const [autoLogout, setAutoLogout] = useState(String(autoLogoutMinutes))
  const [pendingDisable, setPendingDisable] = useState(false)
  const [setupOpen, setSetupOpen] = useState(false)
  const [setupData, setSetupData] = useState<TwoFactorSetup | null>(null)
  const [setupCode, setSetupCode] = useState('')
  const [setupError, setSetupError] = useState<string | null>(null)
  const [recoveryOpen, setRecoveryOpen] = useState(false)
  const [codes, setCodes] = useState<string[]>([])
  const [isWorking, setIsWorking] = useState(false)

  const dirty =
    JSON.stringify(policy) !== JSON.stringify(passwordPolicy) ||
    Number(autoLogout) !== autoLogoutMinutes

  const updatePolicy = (patch: Partial<PasswordPolicy>) => {
    setPolicy((current) => ({ ...current, ...patch }))
  }

  const savePolicy = () => {
    if (!Number.isFinite(policy.minLength) || policy.minLength < 8 || policy.minLength > 64) {
      notify('La longitud mínima debe estar entre 8 y 64 caracteres.', 'error')
      return
    }
    void Promise.resolve(onSavePolicy?.(policy, Number(autoLogout))).catch(() => {
      notify('No se ha podido guardar la política de seguridad', 'error')
    })
    notify('Política de seguridad guardada', 'success')
  }

  const startSetup = async () => {
    setIsWorking(true)

    try {
      const setup = await setupTwoFactor()
      setSetupData(setup)
      setSetupCode('')
      setSetupError(null)
      setSetupOpen(true)
    } catch (error) {
      notify(
        error instanceof ApiError ? error.message : 'No se ha podido iniciar la configuración de 2FA.',
        'error',
      )
    } finally {
      setIsWorking(false)
    }
  }

  const confirmSetup = async () => {
    const code = setupCode.trim()

    if (!code) {
      setSetupError('Introduce el código de verificación')
      return
    }

    setIsWorking(true)
    setSetupError(null)

    try {
      await confirmTwoFactor(code)
      setEnabled(true)
      setSetupOpen(false)
      setCodes(setupData?.recoveryCodes ?? [])
      setRecoveryOpen(true)
      await refresh?.()
      notify('Verificación en dos pasos activada', 'success')
    } catch (error) {
      const message =
        error instanceof ApiError
          ? (error.errors?.code?.[0] ?? error.message)
          : 'No se ha podido confirmar la verificación en dos pasos.'
      setSetupError(message)
      notify(message, 'error')
    } finally {
      setIsWorking(false)
    }
  }

  const confirmDisable = async () => {
    setIsWorking(true)

    try {
      await disableTwoFactor()
      setEnabled(false)
      setPendingDisable(false)
      setCodes([])
      await refresh?.()
      notify('Verificación en dos pasos desactivada', 'info')
    } catch (error) {
      setPendingDisable(false)
      notify(
        error instanceof ApiError ? error.message : 'No se ha podido desactivar la verificación en dos pasos.',
        'error',
      )
    } finally {
      setIsWorking(false)
    }
  }

  const regenerateCodes = async () => {
    setIsWorking(true)

    try {
      const result = await regenerateRecoveryCodes()
      setCodes(result.recoveryCodes)
      setRecoveryOpen(true)
      notify('Nuevos códigos generados; los anteriores quedan invalidados.', 'success')
    } catch (error) {
      notify(
        error instanceof ApiError ? error.message : 'No se han podido regenerar los códigos.',
        'error',
      )
    } finally {
      setIsWorking(false)
    }
  }

  const copyCodes = async () => {
    try {
      await navigator.clipboard.writeText(codes.join('\n'))
      notify('Códigos copiados al portapapeles', 'success')
    } catch {
      notify('No se pudo copiar automáticamente.', 'error')
    }
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader
            title="Verificación en dos pasos"
            subtitle="Protección adicional al iniciar sesión"
            action={<Fingerprint size={18} className="text-stadio-gray" />}
          />
          <CardBody className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-100 p-3 dark:border-white/10">
              <div>
                <p className="text-sm font-bold text-stadio-black dark:text-white">
                  {enabled ? 'Verificación activa' : 'Verificación desactivada'}
                </p>
                <p className="mt-0.5 text-xs text-stadio-gray dark:text-white/50">
                  {enabled
                    ? 'Se solicita un código adicional al iniciar sesión.'
                    : 'La cuenta está protegida únicamente por contraseña.'}
                </p>
              </div>
              <ToggleSwitch
                checked={enabled}
                onChange={() => {
                  if (enabled) setPendingDisable(true)
                  else void startSetup()
                }}
                label="Verificación en dos pasos"
              />
            </div>

            {enabled && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-100 p-3 dark:border-white/10">
                <div>
                  <p className="text-sm font-bold text-stadio-black dark:text-white">
                    Códigos de recuperación
                  </p>
                  <p className="mt-0.5 text-xs text-stadio-gray dark:text-white/50">
                    Se muestran una única vez. Al regenerarlos, los anteriores dejan de ser válidos.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={isWorking}
                  onClick={() => {
                    void regenerateCodes()
                  }}
                >
                  Generar nuevos
                </Button>
              </div>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Política de contraseñas"
            subtitle="Requisitos mínimos para las cuentas"
            action={<ShieldCheck size={18} className="text-stadio-gray" />}
          />
          <CardBody className="space-y-4">
            <Field label="Longitud mínima (8-64 caracteres)">
              <Input
                type="number"
                min={8}
                max={64}
                value={policy.minLength}
                onChange={(event) => updatePolicy({ minLength: Number(event.target.value) })}
              />
            </Field>
            <div className="space-y-2">
              {[
                { key: 'requireMixedCase' as const, label: 'Exigir mayúsculas y minúsculas' },
                { key: 'requireNumbers' as const, label: 'Exigir al menos un número' },
                { key: 'requireSymbols' as const, label: 'Exigir al menos un símbolo' },
              ].map((rule) => (
                <div
                  key={rule.key}
                  className="flex items-center justify-between gap-3 rounded-lg border border-gray-100 p-3 dark:border-white/10"
                >
                  <span className="text-xs text-stadio-gray-dark dark:text-white/60">
                    {rule.label}
                  </span>
                  <ToggleSwitch
                    checked={policy[rule.key]}
                    onChange={() => updatePolicy({ [rule.key]: !policy[rule.key] })}
                    label={rule.label}
                  />
                </div>
              ))}
            </div>
            <Field label="Cierre de sesión automático">
              <Select value={autoLogout} onChange={(event) => setAutoLogout(event.target.value)}>
                <option value="15">15 minutos</option>
                <option value="30">30 minutos</option>
                <option value="60">1 hora</option>
                <option value="120">2 horas</option>
                <option value="0">Nunca</option>
              </Select>
            </Field>
            <div className="flex flex-wrap items-center justify-between gap-2">
              {dirty ? (
                <Badge variant="warning" dot>
                  Cambios sin guardar
                </Badge>
              ) : (
                <span className="text-xs text-stadio-gray">Sin cambios</span>
              )}
              <Button type="button" onClick={savePolicy}>
                <Save size={15} /> GUARDAR POLÍTICA
              </Button>
            </div>
          </CardBody>
        </Card>
      </div>

      <Confirmation
        open={pendingDisable}
        title="Desactivar verificación en dos pasos"
        message="La cuenta quedará protegida únicamente por contraseña. Esta acción requiere confirmación."
        confirmLabel="Desactivar"
        danger
        onConfirm={() => {
          void confirmDisable()
        }}
        onCancel={() => setPendingDisable(false)}
      />

      <Modal
        open={setupOpen}
        onClose={() => {
          setSetupOpen(false)
          setSetupError(null)
        }}
        title="Configurar verificación en dos pasos"
        size="lg"
      >
        {setupData && (
          <div className="space-y-4">
            <p className="text-sm text-stadio-gray dark:text-white/60">
              Añade esta cuenta en tu aplicación de autenticación e introduce el código generado.
            </p>

            <div className="rounded-xl border border-gray-100 bg-stadio-gray-light p-3 dark:border-white/10 dark:bg-white/5">
              <p className="text-xs font-bold uppercase tracking-wider text-stadio-gray">
                Clave secreta
              </p>
              <code className="mt-1 block break-all text-sm font-bold text-stadio-black dark:text-white">
                {setupData.secret}
              </code>
              <p className="mt-2 break-all text-[11px] text-stadio-gray dark:text-white/50">
                {setupData.otpauthUrl}
              </p>
            </div>

            <div>
              <p className="text-sm font-bold text-stadio-black dark:text-white">
                Códigos de recuperación
              </p>
              <p className="mt-0.5 text-xs text-stadio-gray dark:text-white/50">
                Guárdalos en un lugar seguro. Solo se muestran ahora.
              </p>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {(setupData.recoveryCodes ?? []).map((code) => (
                  <code
                    key={code}
                    className="rounded-lg border border-gray-100 bg-stadio-gray-light px-3 py-2 text-center text-xs font-bold text-stadio-black dark:border-white/10 dark:bg-white/5 dark:text-white"
                  >
                    {code}
                  </code>
                ))}
              </div>
            </div>

            <Field label="Código de verificación">
              <Input
                value={setupCode}
                onChange={(event) => setSetupCode(event.target.value)}
                placeholder="123456"
                autoComplete="one-time-code"
              />
            </Field>
            {setupError && (
              <p role="alert" className="text-xs font-semibold text-stadio-red">
                {setupError}
              </p>
            )}

            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="secondary"
                className="flex-1"
                onClick={() => setSetupOpen(false)}
              >
                CANCELAR
              </Button>
              <Button
                type="button"
                className="flex-1"
                disabled={isWorking}
                onClick={() => {
                  void confirmSetup()
                }}
              >
                CONFIRMAR
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={recoveryOpen}
        onClose={() => setRecoveryOpen(false)}
        title="Códigos de recuperación"
      >
        <div className="space-y-3">
          <p className="text-sm text-stadio-gray dark:text-white/60">
            Guarda estos códigos en un lugar seguro. Solo se muestran ahora; al cerrar esta ventana
            no podrás volver a consultarlos.
          </p>
          <div className="grid grid-cols-2 gap-2">
            {codes.map((code) => (
              <code
                key={code}
                className="rounded-lg border border-gray-100 bg-stadio-gray-light px-3 py-2 text-center text-xs font-bold text-stadio-black dark:border-white/10 dark:bg-white/5 dark:text-white"
              >
                {code}
              </code>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="secondary" className="flex-1" onClick={() => void copyCodes()}>
              <Copy size={14} /> COPIAR
            </Button>
            <Button type="button" className="flex-1" onClick={() => setRecoveryOpen(false)}>
              HECHO
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
