import { Bell, Globe2, Palette, Scale } from 'lucide-react'
import { Card, CardBody, CardHeader } from './Card'
import { Field, Select } from './Input'
import { ToggleSwitch } from './ToggleSwitch'
import { useTheme } from '../hooks/useTheme'
import { useToast } from '../hooks/useToast'
import {
  DEFAULT_PREFERENCES,
  type ProfilePreferences,
} from '../features/profile/usePreferences'

interface ProfilePreferencesCardProps {
  preferences?: ProfilePreferences
  onPreferencesChange?: (preferences: ProfilePreferences) => void | Promise<void>
}

export function ProfilePreferencesCard({
  preferences = DEFAULT_PREFERENCES,
  onPreferencesChange,
}: ProfilePreferencesCardProps) {
  const { isDark, toggleTheme } = useTheme()
  const { notify } = useToast()

  const update = async (next: ProfilePreferences, message: string) => {
    try {
      await onPreferencesChange?.(next)
      notify(message, 'success')
    } catch {
      notify('No se han podido guardar las preferencias', 'error')
    }
  }

  const toggleThemePreference = () => {
    const nextTheme = isDark ? 'light' : 'dark'
    toggleTheme()
    void update({ ...preferences, theme: nextTheme }, 'Preferencia de tema guardada')
  }

  return (
    <Card>
      <CardHeader
        title="PREFERENCIAS"
        action={<Palette size={18} className="text-stadio-gray" />}
      />
      <CardBody className="space-y-3">
        <div className="flex items-center justify-between rounded-xl border border-gray-100 p-4 dark:border-white/10">
          <div>
            <p className="text-sm font-bold text-stadio-black dark:text-white">Modo oscuro</p>
            <p className="text-xs text-stadio-gray">Cambia la apariencia de la aplicación</p>
          </div>
          <ToggleSwitch
            checked={isDark}
            onChange={toggleThemePreference}
            label="Modo oscuro"
          />
        </div>

        <div className="rounded-xl border border-gray-100 p-4 dark:border-white/10">
          <Field label="Idioma">
            <div className="flex items-center gap-2">
              <Globe2 size={16} className="text-stadio-gray" />
              <Select
                value={preferences.language}
                onChange={(event) => {
                  const language = event.target.value as ProfilePreferences['language']
                  void update(
                    { ...preferences, language },
                    'Preferencia de idioma guardada',
                  )
                }}
              >
                <option value="es">Español</option>
                <option value="en">English</option>
              </Select>
            </div>
          </Field>
        </div>

        <div className="rounded-xl border border-gray-100 p-4 dark:border-white/10">
          <Field label="Unidad de peso">
            <div className="flex items-center gap-2">
              <Scale size={16} className="text-stadio-gray" />
              <Select
                value={preferences.weightUnit}
                onChange={(event) => {
                  const weightUnit = event.target.value as ProfilePreferences['weightUnit']
                  void update(
                    { ...preferences, weightUnit },
                    'Preferencia de unidad guardada',
                  )
                }}
              >
                <option value="kg">Kilogramos (kg)</option>
                <option value="lb">Libras (lb)</option>
              </Select>
            </div>
          </Field>
        </div>

        <div className="rounded-xl border border-gray-100 p-4 dark:border-white/10">
          <div className="flex items-start gap-3">
            <Bell size={18} className="mt-0.5 text-stadio-red" />
            <div>
              <p className="text-sm font-bold text-stadio-black dark:text-white">
                Notificaciones
              </p>
              <p className="text-xs text-stadio-gray">Elige qué comunicaciones quieres recibir</p>
            </div>
          </div>
          <div className="mt-3 space-y-1 border-t border-gray-100 pt-3 dark:border-white/10">
            {(
              [
                ['email', 'Avisos por correo', 'Comunicaciones enviadas a tu correo electrónico.'],
                ['push', 'Notificaciones push', 'Avisos en tu dispositivo móvil.'],
                ['inApp', 'Avisos en la aplicación', 'Mensajes dentro de STADIO.'],
              ] as const
            ).map(([key, label, description]) => (
              <div key={key} className="flex items-center justify-between gap-3 py-2">
                <div>
                  <p className="text-sm font-semibold text-stadio-black dark:text-white">
                    {label}
                  </p>
                  <p className="text-xs text-stadio-gray">{description}</p>
                </div>
                <ToggleSwitch
                  checked={preferences.notifications[key]}
                  onChange={() => {
                    void update(
                      {
                        ...preferences,
                        notifications: {
                          ...preferences.notifications,
                          [key]: !preferences.notifications[key],
                        },
                      },
                      'Preferencia de notificaciones guardada',
                    )
                  }}
                  label={label}
                />
              </div>
            ))}
          </div>
        </div>
      </CardBody>
    </Card>
  )
}
