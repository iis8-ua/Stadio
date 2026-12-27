import { useState } from "react";
import { CalendarClock, Check, Globe2, Palette, Save } from "lucide-react";
import { Badge } from "../Badge";
import { Button } from "../Button";
import { Card, CardBody, CardHeader } from "../Card";
import { Field, Select } from "../Input";
import { useToast } from "../../hooks/useToast";
import { useTheme, type ThemeMode } from "../../hooks/useTheme";
import {
  updatePreferences,
  usePreferences,
  type DateFormat,
  type Language,
  type TimeFormat,
} from "../../features/settings/preferences";
import { appendAudit } from "../../features/settings/auditLog";

const THEMES: { id: ThemeMode; label: string; description: string }[] = [
  { id: "light", label: "Claro", description: "Interfaz luminosa" },
  { id: "dark", label: "Oscuro", description: "Interfaz oscura" },
  { id: "system", label: "Sistema", description: "Sigue la preferencia del dispositivo" },
];

const TIMEZONES = [
  { value: "Europe/Madrid", label: "Europa/Madrid" },
  { value: "Europe/London", label: "Europa/Londres" },
  { value: "America/New_York", label: "América/Nueva York" },
  { value: "America/Mexico_City", label: "América/Ciudad de México" },
  { value: "UTC", label: "UTC" },
];

export function PreferencesSettings() {
  const preferences = usePreferences();
  const { mode, setMode } = useTheme();
  const { notify } = useToast();
  const [draft, setDraft] = useState({
    language: preferences.language,
    dateFormat: preferences.dateFormat,
    timeFormat: preferences.timeFormat,
    timezone: preferences.timezone,
  });
  const dirty =
    draft.language !== preferences.language ||
    draft.dateFormat !== preferences.dateFormat ||
    draft.timeFormat !== preferences.timeFormat ||
    draft.timezone !== preferences.timezone;

  const save = () => {
    updatePreferences({
      language: draft.language,
      dateFormat: draft.dateFormat,
      timeFormat: draft.timeFormat,
      timezone: draft.timezone,
    });
    appendAudit("Preferencias", "Actualización de las preferencias personales de administración.", "Preferencias");
    notify("Preferencias personales guardadas", "success");
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-blue-200 bg-stadio-blue-bg p-3 text-xs text-stadio-blue dark:border-blue-900/50 dark:bg-blue-950/30 dark:text-blue-200">
        Estas preferencias son personales del administrador. No modifican la configuración
        global del gimnasio ni la experiencia de otros usuarios.
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader
            title="Apariencia"
            subtitle="Se aplica inmediatamente en este dispositivo"
            action={<Palette size={18} className="text-stadio-gray" />}
          />
          <CardBody>
            <div className="grid gap-2 sm:grid-cols-3">
              {THEMES.map((theme) => (
                <button
                  key={theme.id}
                  type="button"
                  onClick={() => {
                    setMode(theme.id);
                    notify(`Tema ${theme.label.toLowerCase()} aplicado`, "info");
                  }}
                  className={`rounded-xl border p-3 text-left transition-colors ${
                    mode === theme.id
                      ? "border-stadio-red bg-stadio-red/5"
                      : "border-gray-100 hover:bg-stadio-gray-light/60 dark:border-white/10 dark:hover:bg-white/5"
                  }`}
                >
                  <span className="flex items-center justify-between">
                    <span className="text-sm font-bold text-stadio-black dark:text-white">{theme.label}</span>
                    {mode === theme.id && <Check size={15} className="text-stadio-red" />}
                  </span>
                  <span className="mt-1 block text-xs text-stadio-gray dark:text-white/50">{theme.description}</span>
                </button>
              ))}
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Idioma y región"
            subtitle="Formato de fechas, horas y zona horaria"
            action={<Globe2 size={18} className="text-stadio-gray" />}
          />
          <CardBody className="space-y-4">
            <Field label="Idioma">
              <Select
                value={draft.language}
                onChange={(event) => setDraft((current) => ({ ...current, language: event.target.value as Language }))}
              >
                <option value="es">Español</option>
                <option value="en">English</option>
              </Select>
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Formato de fecha">
                <Select
                  value={draft.dateFormat}
                  onChange={(event) => setDraft((current) => ({ ...current, dateFormat: event.target.value as DateFormat }))}
                >
                  <option value="dd/mm/yyyy">DD/MM/AAAA</option>
                  <option value="dd-mm-yyyy">DD-MM-AAAA</option>
                  <option value="yyyy-mm-dd">AAAA-MM-DD</option>
                </Select>
              </Field>
              <Field label="Formato de hora">
                <Select
                  value={draft.timeFormat}
                  onChange={(event) => setDraft((current) => ({ ...current, timeFormat: event.target.value as TimeFormat }))}
                >
                  <option value="24h">24 horas (18:30)</option>
                  <option value="12h">12 horas (6:30 PM)</option>
                </Select>
              </Field>
            </div>
            <Field label="Zona horaria">
              <Select
                value={draft.timezone}
                onChange={(event) => setDraft((current) => ({ ...current, timezone: event.target.value }))}
              >
                {TIMEZONES.map((timezone) => (
                  <option key={timezone.value} value={timezone.value}>{timezone.label}</option>
                ))}
              </Select>
            </Field>
            <div className="rounded-lg bg-stadio-gray-light p-2.5 text-[11px] text-stadio-gray-dark dark:bg-white/5 dark:text-white/50">
              <CalendarClock size={13} className="mr-1 inline" />
              Vista previa: {draft.dateFormat === "yyyy-mm-dd" ? "2026-11-05" : draft.dateFormat === "dd-mm-yyyy" ? "05-11-2026" : "05/11/2026"} · {draft.timeFormat === "24h" ? "18:30" : "6:30 PM"}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              {dirty ? <Badge variant="warning" dot>Cambios sin guardar</Badge> : <span className="text-xs text-stadio-gray">Sin cambios</span>}
              <Button onClick={save}><Save size={15} /> GUARDAR PREFERENCIAS</Button>
            </div>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
