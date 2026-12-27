import { useState } from "react";
import { Activity, Bell, CalendarDays, Globe, Palette, TrendingUp } from "lucide-react";
import { BackButton } from "../../components/BackButton";
import { Card, CardHeader, CardBody } from "../../components/Card";
import { Field, Select } from "../../components/Input";
import { ToggleSwitch } from "../../components/ToggleSwitch";
import { Badge } from "../../components/Badge";
import { useTheme } from "../../hooks/useTheme";
import {
  updatePreferences,
  usePreferences,
  type DistanceUnit,
  type Language,
  type LengthUnit,
  type WeightUnit,
} from "../../features/settings/preferences";

type ReminderKey = "training" | "classes" | "weekly";

const REMINDER_OPTIONS: { key: ReminderKey; label: string; description: string; icon: typeof Activity }[] = [
  { key: "training", label: "Entrenamientos", description: "Recuérdame registrar mis entrenamientos", icon: Activity },
  { key: "classes", label: "Clases reservadas", description: "Aviso antes de cada clase que tengo reservada", icon: CalendarDays },
  { key: "weekly", label: "Resumen semanal", description: "Resumen de mi actividad cada semana", icon: TrendingUp },
];

export function ClientSettingsPage() {
  const { isDark, toggleTheme } = useTheme();
  const prefs = usePreferences();
  const [reminders, setReminders] = useState<{ enabled: boolean } & Record<ReminderKey, boolean>>({
    enabled: true,
    training: true,
    classes: true,
    weekly: false,
  });
  const [lead, setLead] = useState("30");

  const toggleEnabled = () => setReminders((r) => ({ ...r, enabled: !r.enabled }));
  const toggleReminder = (key: ReminderKey) => setReminders((r) => ({ ...r, [key]: !r[key] }));

  return (
    <div className="space-y-5">
      <BackButton />
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-stadio-black dark:text-white">Configuración</h1>
        <p className="mt-1 text-sm text-stadio-gray dark:text-white/50">Preferencias de tu cuenta</p>
      </div>

      <Card>
        <CardHeader title="PERSONALIZACIÓN" action={<Globe size={18} className="text-stadio-gray" />} />
        <CardBody className="space-y-4">
          <Field label="Idioma">
            <Select
              value={prefs.language}
              onChange={(e) => updatePreferences({ language: e.target.value as Language })}
            >
              <option value="es">Español</option>
              <option value="en">English</option>
            </Select>
          </Field>

          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Peso">
              <Select
                value={prefs.weightUnit}
                onChange={(e) => updatePreferences({ weightUnit: e.target.value as WeightUnit })}
              >
                <option value="kg">Kilogramos (kg)</option>
                <option value="lb">Libras (lb)</option>
              </Select>
            </Field>
            <Field label="Distancia">
              <Select
                value={prefs.distanceUnit}
                onChange={(e) => updatePreferences({ distanceUnit: e.target.value as DistanceUnit })}
              >
                <option value="km">Kilómetros (km)</option>
                <option value="mi">Millas (mi)</option>
              </Select>
            </Field>
            <Field label="Medidas corporales">
              <Select
                value={prefs.lengthUnit}
                onChange={(e) => updatePreferences({ lengthUnit: e.target.value as LengthUnit })}
              >
                <option value="cm">Centímetros (cm)</option>
                <option value="in">Pulgadas (in)</option>
              </Select>
            </Field>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="CONFIGURACIÓN" />
        <CardBody className="space-y-3">
          <div className="flex items-center justify-between rounded-xl border border-gray-100 p-4 dark:border-white/10">
            <div className="flex items-center gap-3">
              <Palette size={20} className="text-stadio-gray" />
              <div>
                <p className="text-sm font-bold text-stadio-black dark:text-white">Modo oscuro</p>
                <p className="text-xs text-stadio-gray">Cambia la apariencia de la aplicación</p>
              </div>
            </div>
            <ToggleSwitch checked={isDark} onChange={toggleTheme} label="Modo oscuro" />
          </div>

          <div className="rounded-xl border border-gray-100 p-4 dark:border-white/10">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Bell size={20} className="text-stadio-gray" />
                <div>
                  <p className="text-sm font-bold text-stadio-black dark:text-white">Recordatorios</p>
                  <p className="text-xs text-stadio-gray">Notificaciones de entrenamientos y clases</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant={reminders.enabled ? "success" : "neutral"}>
                  {reminders.enabled ? "Activas" : "Desactivadas"}
                </Badge>
                <ToggleSwitch checked={reminders.enabled} onChange={toggleEnabled} label="Activar recordatorios" />
              </div>
            </div>

            {reminders.enabled && (
              <div className="mt-3 space-y-1 border-t border-gray-100 pt-3 dark:border-white/10">
                {REMINDER_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  return (
                    <div key={opt.key} className="flex items-center justify-between gap-3 py-2">
                      <div className="flex items-center gap-2.5">
                        <Icon size={16} className="text-stadio-gray" />
                        <div>
                          <p className="text-sm font-semibold text-stadio-black dark:text-white">{opt.label}</p>
                          <p className="text-xs text-stadio-gray">{opt.description}</p>
                        </div>
                      </div>
                      <ToggleSwitch
                        checked={reminders[opt.key]}
                        onChange={() => toggleReminder(opt.key)}
                        label={opt.label}
                      />
                    </div>
                  );
                })}

                <div className="flex items-center justify-between gap-3 pt-2">
                  <div>
                    <p className="text-sm font-semibold text-stadio-black dark:text-white">Antelación</p>
                    <p className="text-xs text-stadio-gray">Con cuánto tiempo avisarte</p>
                  </div>
                  <Select value={lead} onChange={(e) => setLead(e.target.value)} className="w-36">
                    <option value="15">15 minutos</option>
                    <option value="30">30 minutos</option>
                    <option value="60">1 hora</option>
                    <option value="1440">1 día</option>
                  </Select>
                </div>
              </div>
            )}
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
