import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, CalendarDays, Languages, Mail, MapPin, Pencil, Phone, ShieldCheck, User } from 'lucide-react'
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
import { useAuth } from '../features/auth/authContext'
import { useAvatar } from '../features/profile/useAvatar'
import { useProfile } from '../features/profile/useProfile'
import { usePreferences } from '../features/profile/usePreferences'
import { profileFullName } from '../features/profile/profileFormat'
import { useToast } from '../hooks/useToast'
import { initialsForName } from '../utils/user'
import { ReceptionProfile } from './ReceptionProfile'

export function AdminProfile() {
  const { role } = useAuth()

  if (role === 'reception') {
    return <ReceptionProfile />
  }

  return <AdminProfileContent />
}

function AdminProfileContent() {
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
    <>
      <ProfileView
        initials={initialsForName(name)}
        avatar={profile.avatarUrl ?? undefined}
        onAvatarSelect={handleAvatarSelect}
        onAvatarRemove={profile.avatarUrl ? handleAvatarRemove : undefined}
        onAvatarError={(message) => notify(message, 'error')}
        name={name}
        email={profile.email}
        badges={
          <Badge variant="success" dot>
            Administradora
          </Badge>
        }
        action={
          <Button variant="secondary" size="sm" onClick={() => setEditOpen(true)}>
            <Pencil size={16} /> EDITAR PERFIL
          </Button>
        }
      >
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader title="DATOS DE CONTACTO" />
            <CardBody className="space-y-3">
              <ProfileInfoRow icon={Mail} label="Correo electrónico" value={profile.email} />
              <ProfileInfoRow icon={Phone} label="Teléfono" value={profile.phone} />
              <ProfileInfoRow
                icon={CalendarDays}
                label="Fecha de nacimiento"
                value={profile.birthDate ?? undefined}
              />
              <ProfileInfoRow icon={MapPin} label="Dirección" value={profile.address} />
              <ProfileInfoRow icon={MapPin} label="Ciudad" value={profile.city} />
              <ProfileInfoRow icon={MapPin} label="Código postal" value={profile.postalCode} />
              <ProfileInfoRow icon={Languages} label="Idiomas" value={profile.languages} />
              <ProfileInfoRow icon={User} label="Biografía" value={profile.bio} />
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="SEGURIDAD DE LA CUENTA"
              action={<ShieldCheck size={18} className="text-stadio-gray" />}
            />
            <CardBody className="space-y-3">
              <div className="flex items-center justify-between gap-2 text-sm">
                <span className="text-stadio-gray-dark dark:text-white/70">
                  Verificación en dos pasos
                </span>
                <Badge variant={profile.twoFactorEnabled ? 'success' : 'neutral'} dot>
                  {profile.twoFactorEnabled ? 'Activada' : 'Desactivada'}
                </Badge>
              </div>
              <div className="flex items-center justify-between gap-2 text-sm">
                <span className="text-stadio-gray-dark dark:text-white/70">
                  Correo electrónico
                </span>
                <Badge variant={profile.emailVerified ? 'success' : 'warning'} dot>
                  {profile.emailVerified ? 'Verificado' : 'Pendiente'}
                </Badge>
              </div>
              <Link
                to="/admin/settings#security"
                className="inline-flex items-center gap-1 text-xs font-semibold text-stadio-red hover:underline"
              >
                Gestionar seguridad <ArrowRight size={13} />
              </Link>
            </CardBody>
          </Card>

          <div className="lg:col-span-2">
            <ProfilePreferencesCard
              preferences={preferences}
              onPreferencesChange={async (next) => {
                await savePreferences(next)
              }}
            />
          </div>
        </div>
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
    </>
  )
}
