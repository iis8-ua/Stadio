import { Globe2, Palette } from "lucide-react";
import { Card, CardBody, CardHeader } from "./Card";
import { Field, Select } from "./Input";
import { ToggleSwitch } from "./ToggleSwitch";
import { useTheme } from "../hooks/useTheme";
import { useToast } from "../hooks/useToast";
import {
  updatePreferences,
  usePreferences,
  type Language,
} from "../features/settings/preferences";

export function ProfilePreferencesCard() {
  const { isDark, toggleTheme } = useTheme();
  const preferences = usePreferences();
  const { notify } = useToast();

  return (
    <Card>
      <CardHeader title="PREFERENCIAS" action={<Palette size={18} className="text-stadio-gray" />} />
      <CardBody className="space-y-3">
        <div className="flex items-center justify-between rounded-xl border border-gray-100 p-4 dark:border-white/10">
          <div>
            <p className="text-sm font-bold text-stadio-black dark:text-white">Modo oscuro</p>
            <p className="text-xs text-stadio-gray">Cambia la apariencia de la aplicación</p>
          </div>
          <ToggleSwitch checked={isDark} onChange={toggleTheme} label="Modo oscuro" />
        </div>

        <div className="rounded-xl border border-gray-100 p-4 dark:border-white/10">
          <Field label="Idioma">
            <div className="flex items-center gap-2">
              <Globe2 size={16} className="text-stadio-gray" />
              <Select
                value={preferences.language}
                onChange={(event) => {
                  updatePreferences({ language: event.target.value as Language });
                  notify("Preferencia de idioma guardada", "success");
                }}
              >
                <option value="es">Español</option>
                <option value="en">English</option>
              </Select>
            </div>
          </Field>
        </div>
      </CardBody>
    </Card>
  );
}
