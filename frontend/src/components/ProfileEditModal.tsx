import { useState } from 'react'
import type { FormEvent } from 'react'
import { Plus, X } from 'lucide-react'
import type { ProfileUpdateRequest, UserSummary } from '../api/profile'
import { ApiError } from '../api/client'
import { useToast } from '../hooks/useToast'
import { Button } from './Button'
import { Field, Input, Select, Textarea } from './Input'
import { Modal } from './Modal'
import { ProfilePasswordSection } from './ProfilePasswordSection'

export type ProfileFieldKey =
  | 'name'
  | 'lastName'
  | 'email'
  | 'phone'
  | 'sex'
  | 'birthDate'
  | 'address'
  | 'city'
  | 'postalCode'
  | 'goal'
  | 'weight'
  | 'targetWeight'
  | 'frequency'
  | 'skills'
  | 'certifications'
  | 'languages'
  | 'bio'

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
  const [isSaving, setIsSaving] = useState(false)
  const { notify } = useToast()

  const updateDraft = (key: ProfileFieldKey, value: string | string[]) => {
    setDraft((current) => ({ ...current, [key]: value }))
    if (Object.keys(formErrors).length > 0) setFormErrors({})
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
      const digits = phone.replace(/\D/g, '')
      if (!phone) errors.phone = 'El teléfono es obligatorio.'
      else if (digits.length < 9 || digits.length > 15) {
        errors.phone = 'Introduce un teléfono válido (9-15 dígitos).'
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

    for (const field of fields) {
      const value = draft[field]
      if (field === 'skills' || field === 'certifications') {
        payload[field] = value as string[]
      } else if (field === 'weight' || field === 'targetWeight') {
        const raw = String(value).trim()
        if (raw !== '') payload[field] = Number(raw)
      } else if (field === 'sex') {
        if (value === 'Hombre' || value === 'Mujer') payload.sex = value
      } else {
        payload[field] = String(value).trim()
      }
    }

    setIsSaving(true)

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
        for (const [key, messages] of Object.entries(serverErrors)) {
          if (messages[0]) nextErrors[key] = messages[0]
        }
        if (Object.keys(nextErrors).length > 0) setFormErrors(nextErrors)
        else notify(error.message, 'error')
      } else {
        notify('No se ha podido guardar el perfil. Inténtalo de nuevo.', 'error')
      }
    } finally {
      setIsSaving(false)
    }
  }

  const renderField = (field: ProfileFieldKey) => {
    if (field === 'skills' || field === 'certifications') {
      return (
        <ProfileListEditor
          key={field}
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
      )
    }

    if (field === 'sex') {
      return (
        <Field key={field} label="Sexo">
          <Select
            value={String(draft.sex)}
            onChange={(event) => updateDraft('sex', event.target.value)}
          >
            <option value="">Sin especificar</option>
            <option value="Hombre">Hombre</option>
            <option value="Mujer">Mujer</option>
          </Select>
        </Field>
      )
    }

    if (field === 'goal') {
      const options = Array.from(new Set([...GOALS, String(draft.goal)].filter(Boolean)))
      return (
        <Field key={field} label="Objetivo">
          <Select
            value={String(draft.goal)}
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
      )
    }

    if (field === 'frequency') {
      const options = Array.from(
        new Set([...FREQUENCIES, String(draft.frequency)].filter(Boolean)),
      )
      return (
        <Field key={field} label="Entrena por semana">
          <Select
            value={String(draft.frequency)}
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
      )
    }

    if (field === 'birthDate') {
      return (
        <Field key={field} label="Fecha de nacimiento">
          <Input
            type="date"
            value={String(draft.birthDate)}
            onChange={(event) => updateDraft('birthDate', event.target.value)}
          />
        </Field>
      )
    }

    if (field === 'weight' || field === 'targetWeight') {
      return (
        <Field
          key={field}
          label={field === 'weight' ? 'Peso' : 'Peso objetivo'}
        >
          <Input
            type="number"
            step="any"
            min={0}
            inputMode="decimal"
            value={String(draft[field])}
            onChange={(event) => updateDraft(field, event.target.value)}
          />
        </Field>
      )
    }

    if (field === 'bio') {
      return (
        <Field key={field} label="Biografía">
          <Textarea
            value={String(draft.bio)}
            onChange={(event) => updateDraft('bio', event.target.value)}
            rows={3}
          />
        </Field>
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
      <Field key={field} label={labels[field] ?? field}>
        <div className={field === 'email' ? 'flex gap-2' : undefined}>
          <Input
            type={inputType}
            value={String(draft[field])}
            onChange={(event) => updateDraft(field, event.target.value)}
            aria-invalid={Boolean(formErrors[field])}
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
        {formErrors[field] && (
          <span className="mt-1 block text-xs font-semibold text-stadio-red">
            {formErrors[field]}
          </span>
        )}
      </Field>
    )
  }

  return (
    <Modal open={open} onClose={onClose} title="Editar perfil">
      <div className="space-y-4">
        <div className="space-y-3">{fields.map((field) => renderField(field))}</div>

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
