import { useState } from 'react'
import { Award, CalendarDays, Languages, Mail, MapPin, Pencil, Phone, Sparkles, Target, User, Weight } from 'lucide-react'
import { ApiError } from '../api/client'
import { Badge } from '../components/Badge'
import { Button } from '../components/Button'
import { Card, CardBody, CardHeader } from '../components/Card'
import { ErrorState, LoadingState } from '../components/AsyncState'
import { ProfileEditModal } from '../components/ProfileEditModal'
import { ALL_PROFILE_FIELDS } from '../features/profile/profileFields'
import { ProfileInfoRow } from '../components/ProfileInfoRow'
import { ProfilePreferencesCard } from '../components/ProfilePreferencesCard'
import { ProfileView } from '../components/ProfileView'
import { trainerProfileLabel, useAuth } from '../features/auth/authContext'
import { useAvatar } from '../features/profile/useAvatar'
import { useProfile } from '../features/profile/useProfile'
import { usePreferences } from '../features/profile/usePreferences'
import { profileFullName } from '../features/profile/profileFormat'
import { useToast } from '../hooks/useToast'
import { initialsForName } from '../utils/user'

export function TrainerProfile() {
  const { trainerProfile: activeProfile, refresh } = useAuth()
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
          <Badge variant="info" dot>
            {trainerProfileLabel(activeProfile)}
          </Badge>
        }
        action={
          <Button variant="secondary" size="sm" onClick={() => setEditOpen(true)}>
            <Pencil size={16} /> EDITAR PERFIL
          </Button>
        }
      >
        <Card>
          <CardHeader title="DATOS PERSONALES Y DE CONTACTO" />
          <CardBody className="space-y-3">
            <ProfileInfoRow
              icon={User}
              label="Nombre y apellidos"
              value={name}
            />
            <ProfileInfoRow icon={Mail} label="Correo electrónico" value={profile.email} />
            <ProfileInfoRow icon={Phone} label="Teléfono" value={profile.phone} />
            <ProfileInfoRow
              icon={CalendarDays}
              label="Fecha de nacimiento"
              value={profile.birthDate ?? undefined}
            />
            <ProfileInfoRow icon={Target} label="Objetivo" value={profile.goal} />
            <ProfileInfoRow
              icon={Weight}
              label="Peso"
              value={profile.weight != null ? String(profile.weight) : undefined}
            />
            <ProfileInfoRow icon={MapPin} label="Dirección" value={profile.address} />
            <ProfileInfoRow icon={MapPin} label="Ciudad" value={profile.city} />
            <ProfileInfoRow icon={MapPin} label="Código postal" value={profile.postalCode} />
            <ProfileInfoRow icon={Languages} label="Idiomas" value={profile.languages} />
            <ProfileInfoRow icon={User} label="Biografía" value={profile.bio} />
          </CardBody>
        </Card>

        <div className="grid gap-5 sm:grid-cols-2">
          <Card>
            <CardHeader
              title="HABILIDADES"
              subtitle="Competencias profesionales"
              action={<Sparkles size={18} className="text-stadio-gray" />}
            />
            <CardBody>
              {(profile.skills ?? []).length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {(profile.skills ?? []).map((skill) => (
                    <Badge key={skill} variant="neutral">
                      {skill}
                    </Badge>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-stadio-gray dark:text-white/50">
                  Sin habilidades registradas. Puedes añadirlas desde «Editar perfil».
                </p>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="CERTIFICACIONES"
              subtitle="Titulaciones y acreditaciones"
              action={<Award size={18} className="text-stadio-gray" />}
            />
            <CardBody>
              {(profile.certifications ?? []).length > 0 ? (
                <ul className="space-y-1.5">
                  {(profile.certifications ?? []).map((certification) => (
                    <li
                      key={certification}
                      className="flex items-start gap-2 text-sm text-stadio-gray-dark dark:text-white/70"
                    >
                      <Award size={14} className="mt-0.5 shrink-0 text-stadio-red" />
                      {certification}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-stadio-gray dark:text-white/50">
                  Sin certificaciones registradas. Puedes añadirlas desde «Editar perfil».
                </p>
              )}
            </CardBody>
          </Card>
        </div>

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
