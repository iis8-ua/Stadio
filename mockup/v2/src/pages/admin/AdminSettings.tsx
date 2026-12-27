import { useState } from "react";
import {
  Bell,
  Building2,
  CalendarClock,
  Palette,
  Plug,
  ShieldCheck,
  Users,
} from "lucide-react";
import { GymDataSettings } from "../../components/settings/GymDataSettings";
import { ScheduleSettings } from "../../components/ScheduleSettings";
import { NotificationsSettings } from "../../components/settings/NotificationsSettings";
import { IntegrationsSettings } from "../../components/IntegrationsSettings";
import { SecuritySettings } from "../../components/SecuritySettings";
import { RolesPermissions } from "../../components/RolesPermissions";
import { PreferencesSettings } from "../../components/settings/PreferencesSettings";

type SettingsTab =
  | "gym"
  | "schedule"
  | "notifications"
  | "integrations"
  | "security"
  | "roles"
  | "preferences";

const TABS: { id: SettingsTab; label: string; icon: typeof Building2; description: string }[] = [
  { id: "gym", label: "Datos del gimnasio", icon: Building2, description: "Información general y regional" },
  { id: "schedule", label: "Horarios y calendario", icon: CalendarClock, description: "Apertura, cierres y festivos" },
  { id: "notifications", label: "Notificaciones", icon: Bell, description: "Avisos y canales" },
  { id: "integrations", label: "Integraciones", icon: Plug, description: "Servicios externos" },
  { id: "security", label: "Seguridad", icon: ShieldCheck, description: "Acceso, sesiones y auditoría" },
  { id: "roles", label: "Roles y permisos", icon: Users, description: "Perfiles y autorización" },
  { id: "preferences", label: "Preferencias", icon: Palette, description: "Ajustes personales" },
];

function initialTab(): SettingsTab {
  if (typeof window === "undefined") return "gym";
  const requested = window.location.hash.replace("#", "");
  return TABS.some((item) => item.id === requested) ? (requested as SettingsTab) : "gym";
}

export function AdminSettings() {
  const [tab, setTab] = useState<SettingsTab>(initialTab);
  const active = TABS.find((item) => item.id === tab) ?? TABS[0];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-stadio-black dark:text-white">Configuración</h1>
        <p className="mt-1 text-sm text-stadio-gray dark:text-white/50">{active.description}</p>
      </div>

      <div
        role="tablist"
        aria-label="Secciones de configuración"
        className="flex gap-1 overflow-x-auto rounded-xl border border-gray-200 bg-white p-1 dark:border-white/10 dark:bg-stadio-black"
      >
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            role="tab"
            aria-selected={tab === id}
            type="button"
            onClick={() => setTab(id)}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition-colors ${
              tab === id
                ? "bg-stadio-red text-white"
                : "text-stadio-gray-dark hover:bg-stadio-gray-light dark:text-white/60 dark:hover:bg-white/10"
            }`}
          >
            <Icon size={14} /> {label.toUpperCase()}
          </button>
        ))}
      </div>

      <div hidden={tab !== "gym"}><GymDataSettings /></div>
      <div hidden={tab !== "schedule"}><ScheduleSettings /></div>
      <div hidden={tab !== "notifications"}><NotificationsSettings /></div>
      <div hidden={tab !== "integrations"}><IntegrationsSettings /></div>
      <div hidden={tab !== "security"}><SecuritySettings /></div>
      <div hidden={tab !== "roles"}><RolesPermissions /></div>
      <div hidden={tab !== "preferences"}><PreferencesSettings /></div>
    </div>
  );
}
