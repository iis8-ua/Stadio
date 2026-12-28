import { useState } from 'react'
import { CalendarDays, Languages, Mail, MapPin, Pencil, Phone, User } from 'lucide-react'
import { ApiError } from '../api/client'
import { ErrorState, LoadingState } from '../components/AsyncState'
import { Badge } from '../components/Badge'
import { Button } from '../components/Button'
import { Card, CardBody, CardHeader } from '../components/Card'
import { ProfileInfoRow } from '../components/ProfileInfoRow'
import { ProfileEditModal } from '../components/ProfileEditModal'
import { ALL_PROFILE_FIELDS } from '../features/profile/profileFields'
import { ProfilePreferencesCard } from '../components/ProfilePreferencesCard'
import { ProfileView } from '../components/ProfileView'
import { useAuth } from '../features/auth/authContext'
import { useAvatar } from '../features/profile/useAvatar'
import { useProfile } from '../features/profile/useProfile'
import { usePreferences } from '../features/profile/usePreferences'
import { formatProfileDate, profileFullName } from '../features/profile/profileFormat'
import { useToast } from '../hooks/useToast'
import { initialsForName } from '../utils/user'

export function MaintenanceProfile() {
  const { refresh } = useAuth()
  const { profile, setProfile, isLoading, loadError, reload, saveProfile, setAvatarUrl } =
    useProfile()
  const { preferences, savePreferences } = usePreferences()
  const { uploadAvatar, deleteAvatar } = useAvatar()
  const { notify } = useToast()
  const [editOpen, setEditOpen] = useState(false)

  if (isLoading) return <LoadingState />

  if (!profile) {
    return (
      <ErrorState
        message={loadError ?? 'No se ha podido cargar el perfil de mantenimiento.'}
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
        badges={
          <>
            <Badge variant="info">Mantenimiento</Badge>
            <Badge variant="neutral">Empleado</Badge>
          </>
        }
        action={
          <Button variant="secondary" size="sm" onClick={() => setEditOpen(true)}>
            <Pencil size={15} /> Editar
          </Button>
        }
      >
        <Card>
          <CardHeader title="DATOS DE MANTENIMIENTO" />
          <CardBody className="space-y-3">
            <ProfileInfoRow icon={User} label="Nombre y apellidos" value={name} />
            <ProfileInfoRow icon={Mail} label="Correo electrónico" value={profile.email} />
            <ProfileInfoRow icon={Phone} label="Teléfono" value={profile.phone} />
            <ProfileInfoRow
              icon={CalendarDays}
              label="Fecha de nacimiento"
              value={formatProfileDate(profile.birthDate)}
            />
            <ProfileInfoRow icon={MapPin} label="Dirección" value={profile.address} />
            <ProfileInfoRow icon={MapPin} label="Ciudad" value={profile.city} />
            <ProfileInfoRow icon={MapPin} label="Código postal" value={profile.postalCode} />
            <ProfileInfoRow icon={Languages} label="Idiomas" value={profile.languages} />
            <ProfileInfoRow icon={User} label="Habilidades" value={(profile.skills ?? []).join(', ')} />
            <ProfileInfoRow
              icon={User}
              label="Certificaciones"
              value={(profile.certifications ?? []).join(', ')}
            />
            <ProfileInfoRow icon={User} label="Biografía" value={profile.bio} />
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
          fields={ALL_PROFILE_FIELDS}
          onSave={async (payload) => {
            const updated = await saveProfile(payload)
            await refresh?.()
            return updated
          }}
          onSaved={setProfile}
          showPasswordSection
        />
      )}
    </div>
  )
}
