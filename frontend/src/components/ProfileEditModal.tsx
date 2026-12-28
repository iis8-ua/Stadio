import { useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { Plus, X } from 'lucide-react'
import type { ProfileUpdateRequest, UserSummary } from '../api/profile'
import { ApiError } from '../api/client'
import { useToast } from '../hooks/useToast'
import type { ProfileFieldKey } from '../features/profile/profileFields'
import { Button } from './Button'
import { Field, Input, Select, Textarea } from './Input'
import { Modal } from './Modal'
import { ProfilePasswordSection } from './ProfilePasswordSection'

interface ProfileEditModalProps {
  open: boolean
  onClose: () => void
  profile: UserSummary
  fields: ProfileFieldKey[]
  onSave: (payload: ProfileUpdateRequest) => Promise<UserSummary>
  onSaved?: (profile: UserSummary) => void
  showPasswordSection?: boolean
  nameLabel?: string
  emailLabel?: string
  onVerification?: () => void
}

type DraftState = Record<ProfileFieldKey, string | string[]>

const GOALS = [
  'Hipertrofia',
  'Fuerza',
  'Resistencia',
  'Pérdida de grasa',
  'CrossFit',
  'Salud general',
  'Tonificación',
]

const FREQUENCIES = [
  '1 día/semana',
  '2 días/semana',
  '3 días/semana',
  '4 días/semana',
  '5 días/semana',
  '6 días/semana',
  '7 días/semana',
]

function draftFromProfile(profile: UserSummary): DraftState {
  return {
    name: profile.name ?? '',
    lastName: profile.lastName ?? '',
    email: profile.email ?? '',
    phone: profile.phone ?? '',
    sex: profile.sex ?? '',
    birthDate: profile.birthDate ?? '',
    address: profile.address ?? '',
    city: profile.city ?? '',
    postalCode: profile.postalCode ?? '',
    goal: profile.goal ?? '',
    weight: profile.weight !== null && profile.weight !== undefined ? String(profile.weight) : '',
    targetWeight:
      profile.targetWeight !== null && profile.targetWeight !== undefined
        ? String(profile.targetWeight)
        : '',
    frequency: profile.frequency ?? '',
    skills: profile.skills ?? [],
    certifications: profile.certifications ?? [],
    languages: profile.languages ?? '',
    bio: profile.bio ?? '',
  }
}

function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
}

export function ProfileEditModal({
  open,
  onClose,
  profile,
  fields,
  onSave,
  onSaved,
  showPasswordSection = false,
  nameLabel = 'Nombre',
  emailLabel = 'Correo electrónico',
  onVerification,
}: ProfileEditModalProps) {
  const [draft, setDraft] = useState<DraftState>(() => draftFromProfile(profile))
  const [formErrors, setFormErrors] = useState<Record<string, string>>({})
  const [generalError, setGeneralError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const { notify } = useToast()

  const updateDraft = (key: ProfileFieldKey, value: string | string[]) => {
    setDraft((current) => ({ ...current, [key]: value }))
    if (Object.keys(formErrors).length > 0) setFormErrors({})
    if (generalError) setGeneralError(null)
  }

  const validate = (): boolean => {
    const errors: Record<string, string> = {}

    if (fields.includes('name') && !String(draft.name).trim()) {
      errors.name = 'El nombre es obligatorio.'
    }

    if (fields.includes('email')) {
      const email = String(draft.email).trim()
      if (!email) errors.email = 'El correo electrónico es obligatorio.'
      else if (!isValidEmail(email)) errors.email = 'Introduce un correo electrónico válido.'
    }

    if (fields.includes('phone')) {
      const phone = String(draft.phone).trim()
      if (phone) {
        const digits = phone.replace(/\D/g, '')
        if (digits.length < 9 || digits.length > 15) {
          errors.phone = 'Introduce un teléfono válido (9-15 dígitos).'
        }
      }
    }

    for (const numericField of ['weight', 'targetWeight'] as const) {
      if (fields.includes(numericField)) {
        const raw = String(draft[numericField]).trim()
        if (raw !== '' && (Number.isNaN(Number(raw)) || Number(raw) < 0)) {
          errors[numericField] = 'Introduce un peso válido.'
        }
      }
    }

    setFormErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleSubmit = async (event?: FormEvent) => {
    event?.preventDefault()

    if (!validate()) {
      notify('Revisa los datos marcados en rojo', 'error')
      return
    }

    const payload: ProfileUpdateRequest = {}
    const writable = payload as Record<ProfileFieldKey, unknown>

    for (const field of fields) {
      const value = draft[field]
      const raw = String(value).trim()

      if (field === 'name' || field === 'email') {
        writable[field] = raw
      } else if (field === 'skills' || field === 'certifications') {
        writable[field] = Array.isArray(value) ? value : []
      } else if (field === 'weight' || field === 'targetWeight') {
        writable[field] = raw === '' ? null : Number(raw)
      } else if (field === 'sex') {
        writable[field] = value === 'Hombre' || value === 'Mujer' ? value : null
      } else {
        writable[field] = raw === '' ? null : raw
      }
    }

    setIsSaving(true)
    setGeneralError(null)

    try {
      const updated = await onSave(payload)
      onSaved?.(updated)
      const emailChanged =
        fields.includes('email') &&
        String(draft.email).trim().toLowerCase() !== profile.email.toLowerCase()
      notify(emailChanged ? 'Perfil actualizado. Verifica tu nuevo correo.' : 'Perfil actualizado')
      onClose()
    } catch (error) {
      if (error instanceof ApiError) {
        const serverErrors = error.errors ?? {}
        const nextErrors: Record<string, string> = {}
        const unknownErrors: string[] = []

        for (const [key, messages] of Object.entries(serverErrors)) {
          const message = messages[0]
          if (!message) continue
          const rootKey = key.split('.')[0] as ProfileFieldKey
          if (fields.includes(rootKey)) {
            nextErrors[key] = message
          } else {
            unknownErrors.push(message)
          }
        }

        if (Object.keys(nextErrors).length > 0) {
          setFormErrors(nextErrors)
        }
        if (unknownErrors.length > 0) {
          setGeneralError(unknownErrors[0])
        }
        if (Object.keys(nextErrors).length === 0 && unknownErrors.length === 0) {
          setGeneralError(error.message)
        }
      } else {
        setGeneralError('No se ha podido guardar el perfil. Inténtalo de nuevo.')
      }
    } finally {
      setIsSaving(false)
    }
  }

  const errorFor = (field: ProfileFieldKey): string | null => {
    const direct = formErrors[field]
    if (direct) return direct

    const nested = Object.entries(formErrors).find(([key]) => key.startsWith(`${field}.`))
    return nested?.[1] ?? null
  }

  const renderError = (field: ProfileFieldKey): ReactNode => {
    const error = errorFor(field)
    if (!error) return null

    return (
      <p role="alert" className="mt-1 text-xs font-semibold text-stadio-red">
        {error}
      </p>
    )
  }

  const renderField = (field: ProfileFieldKey) => {
    const error = errorFor(field)

    if (field === 'skills' || field === 'certifications') {
      return (
        <div key={field}>
          <ProfileListEditor
            label={field === 'skills' ? 'Habilidades' : 'Certificaciones'}
            placeholder={
              field === 'skills'
                ? 'Ej. Entrenamiento de fuerza'
                : 'Ej. Certificación NSCA-CPT'
            }
            items={draft[field] as string[]}
            onChange={(items) => updateDraft(field, items)}
            emptyText={
              field === 'skills'
                ? 'Aún no has añadido habilidades.'
                : 'Aún no has añadido certificaciones.'
            }
          />
          {renderError(field)}
        </div>
      )
    }

    if (field === 'sex') {
      return (
        <div key={field}>
          <Field label="Sexo">
            <Select
              value={String(draft.sex)}
              aria-invalid={Boolean(error)}
              onChange={(event) => updateDraft('sex', event.target.value)}
            >
              <option value="">Sin especificar</option>
              <option value="Hombre">Hombre</option>
              <option value="Mujer">Mujer</option>
            </Select>
          </Field>
          {renderError(field)}
        </div>
      )
    }

    if (field === 'goal') {
      const options = Array.from(new Set([...GOALS, String(draft.goal)].filter(Boolean)))
      return (
        <div key={field}>
          <Field label="Objetivo">
            <Select
              value={String(draft.goal)}
              aria-invalid={Boolean(error)}
              onChange={(event) => updateDraft('goal', event.target.value)}
            >
              <option value="">Sin objetivo</option>
              {options.map((goal) => (
                <option key={goal} value={goal}>
                  {goal}
                </option>
              ))}
            </Select>
          </Field>
          {renderError(field)}
        </div>
      )
    }

    if (field === 'frequency') {
      const options = Array.from(
        new Set([...FREQUENCIES, String(draft.frequency)].filter(Boolean)),
      )
      return (
        <div key={field}>
          <Field label="Entrena por semana">
            <Select
              value={String(draft.frequency)}
              aria-invalid={Boolean(error)}
              onChange={(event) => updateDraft('frequency', event.target.value)}
            >
              <option value="">Sin frecuencia</option>
              {options.map((frequency) => (
                <option key={frequency} value={frequency}>
                  {frequency}
                </option>
              ))}
            </Select>
          </Field>
          {renderError(field)}
        </div>
      )
    }

    if (field === 'birthDate') {
      return (
        <div key={field}>
          <Field label="Fecha de nacimiento">
            <Input
              type="date"
              value={String(draft.birthDate)}
              aria-invalid={Boolean(error)}
              onChange={(event) => updateDraft('birthDate', event.target.value)}
            />
          </Field>
          {renderError(field)}
        </div>
      )
    }

    if (field === 'weight' || field === 'targetWeight') {
      return (
        <div key={field}>
          <Field label={field === 'weight' ? 'Peso' : 'Peso objetivo'}>
            <Input
              type="number"
              step="any"
              min={0}
              inputMode="decimal"
              value={String(draft[field])}
              aria-invalid={Boolean(error)}
              onChange={(event) => updateDraft(field, event.target.value)}
            />
          </Field>
          {renderError(field)}
        </div>
      )
    }

    if (field === 'bio') {
      return (
        <div key={field}>
          <Field label="Biografía">
            <Textarea
              value={String(draft.bio)}
              aria-invalid={Boolean(error)}
              onChange={(event) => updateDraft('bio', event.target.value)}
              rows={3}
            />
          </Field>
          {renderError(field)}
        </div>
      )
    }

    const labels: Partial<Record<ProfileFieldKey, string>> = {
      name: nameLabel,
      lastName: 'Apellidos',
      email: emailLabel,
      phone: 'Teléfono',
      address: 'Dirección',
      city: 'Ciudad',
      postalCode: 'Código postal',
      languages: 'Idiomas',
    }

    const inputType = field === 'email' ? 'email' : 'text'

    return (
      <div key={field}>
        <Field label={labels[field] ?? field}>
          <div className={field === 'email' ? 'flex gap-2' : undefined}>
            <Input
              type={inputType}
              value={String(draft[field])}
              onChange={(event) => updateDraft(field, event.target.value)}
              aria-invalid={Boolean(error)}
            />
            {field === 'email' && !profile.emailVerified && onVerification && (
              <Button
                type="button"
                variant="secondary"
                className="shrink-0"
                onClick={onVerification}
              >
                Verificar
              </Button>
            )}
          </div>
        </Field>
        {renderError(field)}
      </div>
    )
  }

  return (
    <Modal open={open} onClose={onClose} title="Editar perfil">
      <div className="space-y-4">
        <div className="max-h-[65vh] space-y-3 overflow-y-auto pr-1">
          {fields.map((field) => renderField(field))}
        </div>

        {generalError && (
          <p
            role="alert"
            className="rounded-lg bg-red-50 p-2 text-xs font-semibold text-stadio-red dark:bg-red-950/30"
          >
            {generalError}
          </p>
        )}

        {showPasswordSection && <ProfilePasswordSection />}

        <Button
          type="button"
          className="w-full"
          onClick={() => {
            void handleSubmit()
          }}
          disabled={isSaving}
        >
          GUARDAR CAMBIOS
        </Button>
      </div>
    </Modal>
  )
}

function ProfileListEditor({
  label,
  placeholder,
  items,
  onChange,
  emptyText,
}: {
  label: string
  placeholder: string
  items: string[]
  onChange: (items: string[]) => void
  emptyText: string
}) {
  const [value, setValue] = useState('')

  const addItem = () => {
    const trimmed = value.trim()
    if (!trimmed) return
    if (!items.some((item) => item.toLowerCase() === trimmed.toLowerCase())) {
      onChange([...items, trimmed])
    }
    setValue('')
  }

  return (
    <div>
      <Field label={label}>
        <div className="flex gap-2">
          <Input
            value={value}
            onChange={(event) => setValue(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault()
                addItem()
              }
            }}
            placeholder={placeholder}
          />
          <button
            type="button"
            onClick={addItem}
            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-gray-200 px-3 text-xs font-bold text-stadio-gray-dark transition-colors hover:border-stadio-red/50 hover:text-stadio-red dark:border-white/15 dark:text-white/70"
          >
            <Plus size={14} /> Añadir
          </button>
        </div>
      </Field>
      {items.length === 0 ? (
        <p className="mt-2 text-xs text-stadio-gray dark:text-white/40">{emptyText}</p>
      ) : (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {items.map((item) => (
            <span
              key={item}
              className="inline-flex items-center gap-1.5 rounded-full bg-stadio-gray-light px-2.5 py-1 text-xs font-semibold text-stadio-gray-dark dark:bg-white/10 dark:text-white/70"
            >
              {item}
              <button
                type="button"
                onClick={() => onChange(items.filter((current) => current !== item))}
                aria-label={`Quitar ${item}`}
                className="rounded-full p-0.5 text-stadio-gray hover:bg-black/10 hover:text-stadio-red dark:text-white/50 dark:hover:bg-white/10"
              >
                <X size={12} />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  )
}
