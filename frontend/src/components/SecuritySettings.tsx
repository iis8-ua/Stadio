import { useState } from 'react'
import { Copy, Fingerprint, Save, ShieldCheck } from 'lucide-react'
import { Badge } from './Badge'
import { Button } from './Button'
import { Card, CardBody, CardHeader } from './Card'
import { Confirmation } from './Confirmation'
import { Field, Input, Select } from './Input'
import { Modal } from './Modal'
import { ToggleSwitch } from './ToggleSwitch'
import { useToast } from '../hooks/useToast'

export interface PasswordPolicy {
  minLength: number
  requireMixedCase: boolean
  requireNumbers: boolean
  requireSymbols: boolean
}

interface SecuritySettingsProps {
  twoFactorEnabled: boolean
  onTwoFactorChange?: (enabled: boolean) => void | Promise<void>
  passwordPolicy?: PasswordPolicy
  autoLogoutMinutes?: number
  onSavePolicy?: (policy: PasswordPolicy, autoLogoutMinutes: number) => void | Promise<void>
  recoveryCodes?: string[]
  onGenerateRecoveryCodes?: () => void | Promise<string[] | void>
}

type PendingAction = { kind: 'toggleTwoFactor'; value: boolean } | null

const DEFAULT_POLICY: PasswordPolicy = {
  minLength: 8,
  requireMixedCase: true,
  requireNumbers: true,
  requireSymbols: false,
}

export function SecuritySettings({
  twoFactorEnabled,
  onTwoFactorChange,
  passwordPolicy = DEFAULT_POLICY,
  autoLogoutMinutes = 30,
  onSavePolicy,
  recoveryCodes = [],
  onGenerateRecoveryCodes,
}: SecuritySettingsProps) {
  const { notify } = useToast()
  const [policy, setPolicy] = useState<PasswordPolicy>({ ...passwordPolicy })
  const [autoLogout, setAutoLogout] = useState(String(autoLogoutMinutes))
  const [pending, setPending] = useState<PendingAction>(null)
  const [codes, setCodes] = useState<string[]>(recoveryCodes)
  const [recoveryOpen, setRecoveryOpen] = useState(false)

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
    void onSavePolicy?.(policy, Number(autoLogout))
    notify('Política de seguridad guardada', 'success')
  }

  const confirmPending = () => {
    if (!pending) return
    if (pending.kind === 'toggleTwoFactor') {
      void onTwoFactorChange?.(pending.value)
      notify(
        pending.value
          ? 'Verificación en dos pasos activada'
          : 'Verificación en dos pasos desactivada',
        pending.value ? 'success' : 'info',
      )
    }
    setPending(null)
  }

  const openRecovery = () => {
    const result = onGenerateRecoveryCodes?.()
    if (result instanceof Promise) {
      void result.then((generated) => {
        if (Array.isArray(generated)) setCodes(generated)
        setRecoveryOpen(true)
      })
    } else {
      if (Array.isArray(result)) setCodes(result)
      setRecoveryOpen(true)
    }
  }

  const closeRecovery = () => {
    setRecoveryOpen(false)
  }

  const regenerateRecovery = () => {
    const result = onGenerateRecoveryCodes?.()
    if (result instanceof Promise) {
      void result.then((generated) => {
        if (Array.isArray(generated)) setCodes(generated)
        notify('Nuevos códigos generados; los anteriores quedan invalidados.', 'success')
      })
    } else {
      if (Array.isArray(result)) setCodes(result)
      notify('Nuevos códigos generados; los anteriores quedan invalidados.', 'success')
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
                  {twoFactorEnabled ? 'Verificación activa' : 'Verificación desactivada'}
                </p>
                <p className="mt-0.5 text-xs text-stadio-gray dark:text-white/50">
                  {twoFactorEnabled
                    ? 'Se solicita un código adicional al iniciar sesión.'
                    : 'La cuenta está protegida únicamente por contraseña.'}
                </p>
              </div>
              <ToggleSwitch
                checked={twoFactorEnabled}
                onChange={() =>
                  setPending({ kind: 'toggleTwoFactor', value: !twoFactorEnabled })
                }
                label="Verificación en dos pasos"
              />
            </div>

            {twoFactorEnabled && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-100 p-3 dark:border-white/10">
                <div>
                  <p className="text-sm font-bold text-stadio-black dark:text-white">
                    Códigos de recuperación
                  </p>
                  <p className="mt-0.5 text-xs text-stadio-gray dark:text-white/50">
                    Se muestran una única vez. Al regenerarlos, los anteriores dejan de ser válidos.
                  </p>
                </div>
                <Button variant="secondary" size="sm" onClick={openRecovery}>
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
              <Button onClick={savePolicy}>
                <Save size={15} /> GUARDAR POLÍTICA
              </Button>
            </div>
          </CardBody>
        </Card>
      </div>

      <Confirmation
        open={pending !== null}
        title={
          pending?.value
            ? 'Activar verificación en dos pasos'
            : 'Desactivar verificación en dos pasos'
        }
        message={
          pending?.value
            ? 'Se solicitará un código adicional en los próximos inicios de sesión.'
            : 'La cuenta quedará protegida únicamente por contraseña. Esta acción requiere confirmación.'
        }
        confirmLabel={pending?.value ? 'Confirmar' : 'Desactivar'}
        danger={Boolean(pending && !pending.value)}
        onConfirm={confirmPending}
        onCancel={() => setPending(null)}
      />

      <Modal open={recoveryOpen} onClose={closeRecovery} title="Códigos de recuperación">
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
            <Button variant="secondary" className="flex-1" onClick={copyCodes}>
              <Copy size={14} /> COPIAR
            </Button>
            <Button variant="secondary" className="flex-1" onClick={regenerateRecovery}>
              REGENERAR
            </Button>
            <Button className="flex-1" onClick={closeRecovery}>
              HECHO
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
