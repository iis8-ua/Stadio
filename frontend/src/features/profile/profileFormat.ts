import type { UserSummary } from '../../api/profile'

export function profileFullName(profile: UserSummary): string {
  return [profile.name, profile.lastName]
    .map((part) => part?.trim())
    .filter(Boolean)
    .join(' ')
}

export function formatProfileDate(value?: string | null): string {
  if (!value) return '—'

  const parsed = new Date(`${value}T00:00:00`)
  if (Number.isNaN(parsed.getTime())) return value

  return parsed.toLocaleDateString('es-ES', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}
