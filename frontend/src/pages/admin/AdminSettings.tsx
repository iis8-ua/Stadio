import { useState } from 'react'
import { SecuritySettings } from '../../components/SecuritySettings'
import { RolesPermissions } from '../../components/RolesPermissions'
import { Card, CardBody } from '../../components/Card'
import { ErrorState, LoadingState } from '../../components/AsyncState'
import { useRolePermissions } from '../../features/settings/useRolePermissions'

type SettingsTab =
  | 'gym'
  | 'schedule'
  | 'notifications'
  | 'integrations'
  | 'security'
  | 'roles'

const TABS: { id: SettingsTab; label: string; description: string }[] = [
  { id: 'gym', label: 'Datos', description: 'Información general y regional' },
  { id: 'schedule', label: 'Horarios y calendario', description: 'Apertura, cierres y festivos' },
  { id: 'notifications', label: 'Notificaciones', description: 'Avisos y canales' },
  { id: 'integrations', label: 'Integraciones', description: 'Servicios externos' },
  { id: 'security', label: 'Seguridad', description: 'Acceso, sesiones y auditoría' },
  { id: 'roles', label: 'Roles y permisos', description: 'Perfiles y autorización' },
]

function initialTab(): SettingsTab {
  if (typeof window === 'undefined') return 'security'
  const requested = window.location.hash.replace('#', '')
  return TABS.some((item) => item.id === requested)
    ? (requested as SettingsTab)
    : 'security'
}

export function AdminSettings() {
  const [tab, setTab] = useState<SettingsTab>(initialTab)
  const active = TABS.find((item) => item.id === tab) ?? TABS[0]
  const { roles, isLoading, error, reload, saveRoles } = useRolePermissions()

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-stadio-black dark:text-white">
          Configuración
        </h1>
        <p className="mt-1 text-sm text-stadio-gray dark:text-white/50">{active.description}</p>
      </div>

      <div
        role="tablist"
        aria-label="Secciones de configuración"
        className="flex gap-1 overflow-x-auto rounded-xl border border-gray-200 bg-white p-1 dark:border-white/10 dark:bg-stadio-black"
      >
        {TABS.map(({ id, label }) => (
          <button
            key={id}
            role="tab"
            aria-selected={tab === id}
            type="button"
            onClick={() => setTab(id)}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition-colors ${
              tab === id
                ? 'bg-stadio-red text-white'
                : 'text-stadio-gray-dark hover:bg-stadio-gray-light dark:text-white/60 dark:hover:bg-white/10'
            }`}
          >
            {label.toUpperCase()}
          </button>
        ))}
      </div>

      {tab === 'security' && <SecuritySettings />}
      {tab === 'roles' &&
        (isLoading ? (
          <LoadingState />
        ) : error ? (
          <ErrorState
            message={error}
            onRetry={() => {
              void reload()
            }}
          />
        ) : (
          <RolesPermissions
            roles={roles}
            onSaveRole={async (roleId, payload) => {
              await saveRoles(
                roles.map((role) =>
                  role.id === roleId ? { ...role, permissions: payload.permissions } : role,
                ),
              )
            }}
          />
        ))}
      {tab !== 'security' && tab !== 'roles' && (
        <Card>
          <CardBody>
            <p className="text-sm text-stadio-gray dark:text-white/50">
              Esta sección se completará en la especificación correspondiente.
            </p>
          </CardBody>
        </Card>
      )}
    </div>
  )
}
