import { CalendarDays, Mail, Phone, User } from 'lucide-react'
import { ErrorState, LoadingState } from '../components/AsyncState'
import { Badge } from '../components/Badge'
import { Card, CardBody, CardHeader } from '../components/Card'
import { ProfileInfoRow } from '../components/ProfileInfoRow'
import { ProfilePreferencesCard } from '../components/ProfilePreferencesCard'
import { ProfileView } from '../components/ProfileView'
import { useProfile } from '../features/profile/useProfile'
import { usePreferences } from '../features/profile/usePreferences'
import { formatProfileDate, profileFullName } from '../features/profile/profileFormat'
import { initialsForName } from '../utils/user'

export function MaintenanceProfile() {
  const { profile, isLoading, loadError, reload } = useProfile()
  const { preferences, savePreferences } = usePreferences()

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

  return (
    <div className="space-y-5">
      <ProfileView
        initials={initialsForName(name)}
        avatar={profile.avatarUrl ?? undefined}
        name={name}
        email={profile.email}
        badges={
          <>
            <Badge variant="info">Mantenimiento</Badge>
            <Badge variant="neutral">Empleado</Badge>
          </>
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
          </CardBody>
        </Card>
        <ProfilePreferencesCard
          preferences={preferences}
          onPreferencesChange={async (next) => {
            await savePreferences(next)
          }}
        />
      </ProfileView>
    </div>
  )
}
