import { useState } from 'react'
import { CalendarDays, Mail, Pencil, Phone, Target, User, Weight } from 'lucide-react'
import { ApiError } from '../api/client'
import { Badge } from '../components/Badge'
import { Button } from '../components/Button'
import { Card, CardBody, CardHeader } from '../components/Card'
import { ErrorState, LoadingState } from '../components/AsyncState'
import { ProfileEditModal } from '../components/ProfileEditModal'
import { ProfileInfoRow } from '../components/ProfileInfoRow'
import { ProfilePreferencesCard } from '../components/ProfilePreferencesCard'
import { ProfileView } from '../components/ProfileView'
import { useAuth } from '../features/auth/authContext'
import { useAvatar } from '../features/profile/useAvatar'
import { useEmailVerification } from '../features/profile/useEmailVerification'
import { useProfile } from '../features/profile/useProfile'
import { usePreferences } from '../features/profile/usePreferences'
import { formatProfileDate, profileFullName } from '../features/profile/profileFormat'
import { useToast } from '../hooks/useToast'
import { initialsForName } from '../utils/user'

export function ClientProfile() {
  const { profile, setProfile, isLoading, loadError, reload, saveProfile, setAvatarUrl } =
    useProfile()
  const { preferences, savePreferences } = usePreferences()
  const { uploadAvatar, deleteAvatar } = useAvatar()
  const { resendVerification, isSending } = useEmailVerification()
  const { refresh } = useAuth()
  const { notify } = useToast()
  const [editOpen, setEditOpen] = useState(false)

  if (isLoading) return <LoadingState />

  if (!profile) {
    return (
      <ErrorState
        message={loadError ?? 'No se ha podido cargar el perfil.'}
        onRetry={() => {
          void reload()
        }}
      />
    )
  }

  const name = profileFullName(profile)

  const handleAvatarSelect = async (file: File) => {
    try {
      const result = await uploadAvatar(file)
      setAvatarUrl(result.avatarUrl)
      await refresh?.()
      notify('Foto de perfil actualizada')
    } catch (error) {
      notify(
        error instanceof ApiError ? error.message : 'No se ha podido actualizar la foto de perfil.',
        'error',
      )
    }
  }

  const handleAvatarRemove = async () => {
    try {
      await deleteAvatar()
      setAvatarUrl(null)
      await refresh?.()
      notify('Foto de perfil eliminada', 'info')
    } catch (error) {
      notify(
        error instanceof ApiError ? error.message : 'No se ha podido eliminar la foto de perfil.',
        'error',
      )
    }
  }

  const handleSaveProfile = async (payload: Parameters<typeof saveProfile>[0]) => {
    const updated = await saveProfile(payload)
    await refresh?.()
    return updated
  }

  const handleResendVerification = async () => {
    try {
      await resendVerification()
      notify('Correo de verificación reenviado')
    } catch {
      notify('No se ha podido reenviar la verificación.', 'error')
    }
  }

  return (
    <div className="space-y-5">
      <ProfileView
        initials={initialsForName(name)}
        avatar={profile.avatarUrl ?? undefined}
        onAvatarSelect={handleAvatarSelect}
        onAvatarRemove={profile.avatarUrl ? handleAvatarRemove : undefined}
        onAvatarError={(message) => notify(message, 'error')}
        name={name}
        email={profile.email}
        badges={<Badge variant="info">Cliente</Badge>}
        action={
          <Button variant="secondary" size="sm" onClick={() => setEditOpen(true)}>
            <Pencil size={15} /> Editar
          </Button>
        }
      >
        {!profile.emailVerified && (
          <Card>
            <CardBody className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-semibold text-stadio-amber">
                  Tu correo no está verificado. Verifícalo para reservar y pagar.
                </p>
                <p className="mt-1 text-xs text-stadio-gray dark:text-white/50">
                  Revisa tu bandeja de entrada o solicita un nuevo enlace de verificación.
                </p>
              </div>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={isSending}
                onClick={() => {
                  void handleResendVerification()
                }}
              >
                Reenviar verificación
              </Button>
            </CardBody>
          </Card>
        )}

        <Card>
          <CardHeader title="DATOS PERSONALES" />
          <CardBody className="grid gap-3 sm:grid-cols-2">
            <ProfileInfoRow icon={Mail} label="Correo electrónico" value={profile.email} />
            <ProfileInfoRow icon={Phone} label="Teléfono" value={profile.phone} />
            <ProfileInfoRow icon={CalendarDays} label="Fecha de nacimiento" value={formatProfileDate(profile.birthDate)} />
            <ProfileInfoRow icon={User} label="Sexo" value={profile.sex} />
            <ProfileInfoRow icon={Target} label="Objetivo" value={profile.goal} />
            <ProfileInfoRow
              icon={Weight}
              label={`Peso objetivo (${preferences.weightUnit})`}
              value={profile.targetWeight != null ? String(profile.targetWeight) : undefined}
            />
          </CardBody>
        </Card>

        <ProfilePreferencesCard
          preferences={preferences}
          onPreferencesChange={async (next) => {
            await savePreferences(next)
          }}
        />
      </ProfileView>

      {editOpen && (
        <ProfileEditModal
          open
          onClose={() => setEditOpen(false)}
          profile={profile}
          fields={['name', 'email', 'sex', 'birthDate', 'goal', 'targetWeight', 'frequency']}
          onSave={handleSaveProfile}
          onSaved={setProfile}
          showPasswordSection
          nameLabel="Nombre de usuario"
          emailLabel="Email"
          onVerification={() => {
            void handleResendVerification()
          }}
        />
      )}
    </div>
  )
}
