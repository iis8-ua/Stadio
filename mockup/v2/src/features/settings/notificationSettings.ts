import { useSyncExternalStore } from "react";

/**
 * Preferencias globales de notificaciones del gimnasio.
 *
 * El envío real depende de las integraciones del backend. Esta capa solo
 * configura reglas y canales; no simula entregas.
 */

export type NotificationChannel = "email" | "push" | "inApp";

export interface NotificationRule {
  id: string;
  label: string;
  description: string;
  enabled: boolean;
  /** Minutos de antelación. null cuando el tipo no admite antelación. */
  leadMinutes: number | null;
  channels: Record<NotificationChannel, boolean>;
}

export const NOTIFICATION_CHANNELS: {
  id: NotificationChannel;
  label: string;
  description: string;
  available: boolean;
}[] = [
  {
    id: "email",
    label: "Email",
    description: "Requiere configurar el servicio de correo",
    available: false,
  },
  {
    id: "push",
    label: "Push",
    description: "Requiere configurar el servicio de notificaciones push",
    available: false,
  },
  {
    id: "inApp",
    label: "En la aplicación",
    description: "Disponible en la bandeja interna de STADIO",
    available: true,
  },
];

export const LEAD_OPTIONS = [
  { value: 15, label: "15 minutos" },
  { value: 30, label: "30 minutos" },
  { value: 60, label: "1 hora" },
  { value: 120, label: "2 horas" },
  { value: 1440, label: "1 día" },
  { value: 2880, label: "2 días" },
];

const STORAGE_KEY = "stadio.notificationSettings.v1";

const DEFAULT_RULES: NotificationRule[] = [
  {
    id: "classReminder",
    label: "Recordatorio de clases reservadas",
    description: "Aviso previo a las clases en las que un cliente tiene plaza.",
    enabled: true,
    leadMinutes: 60,
    channels: { email: false, push: false, inApp: true },
  },
  {
    id: "facilityReminder",
    label: "Recordatorio de reservas de instalaciones",
    description: "Aviso previo a las reservas de pistas y calles de piscina.",
    enabled: true,
    leadMinutes: 120,
    channels: { email: false, push: false, inApp: true },
  },
  {
    id: "classChanges",
    label: "Cambios o cancelaciones de clases",
    description: "Avisos cuando se modifica, cancela o cambia el horario de una clase.",
    enabled: true,
    leadMinutes: null,
    channels: { email: false, push: false, inApp: true },
  },
  {
    id: "sportsChanges",
    label: "Cambios o cancelaciones de actividades deportivas",
    description: "Avisos para actividades de pádel, tenis u otras disciplinas.",
    enabled: true,
    leadMinutes: null,
    channels: { email: false, push: false, inApp: true },
  },
  {
    id: "weeklySummary",
    label: "Resumen semanal de actividad",
    description: "Resumen periódico de actividad para clientes y empleados.",
    enabled: false,
    leadMinutes: null,
    channels: { email: false, push: false, inApp: true },
  },
  {
    id: "importantIncidents",
    label: "Incidencias importantes",
    description: "Avisos de incidencias que afectan al uso de instalaciones o equipamiento.",
    enabled: true,
    leadMinutes: null,
    channels: { email: false, push: false, inApp: true },
  },
];

function cloneRules(rules: NotificationRule[] = DEFAULT_RULES): NotificationRule[] {
  return rules.map((rule) => ({ ...rule, channels: { ...rule.channels } }));
}

function normalize(value: unknown): NotificationRule[] {
  if (!Array.isArray(value)) return cloneRules();
  return DEFAULT_RULES.map((fallback) => {
    const raw = value.find((item): item is Record<string, unknown> => {
      return Boolean(item) && typeof item === "object" && (item as Record<string, unknown>).id === fallback.id;
    });
    if (!raw) return { ...fallback, channels: { ...fallback.channels } };
    const channels = raw.channels;
    return {
      ...fallback,
      enabled: Boolean(raw.enabled),
      leadMinutes:
        typeof raw.leadMinutes === "number" && Number.isFinite(raw.leadMinutes)
          ? raw.leadMinutes
          : fallback.leadMinutes,
      channels: {
        email: Boolean(channels && typeof channels === "object" && (channels as Record<string, unknown>).email),
        push: Boolean(channels && typeof channels === "object" && (channels as Record<string, unknown>).push),
        inApp: Boolean(channels && typeof channels === "object" && (channels as Record<string, unknown>).inApp),
      },
    };
  });
}

function read(): NotificationRule[] {
  if (typeof window === "undefined") return cloneRules();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? normalize(JSON.parse(raw) as unknown) : cloneRules();
  } catch {
    return cloneRules();
  }
}

let rules: NotificationRule[] = read();
const listeners = new Set<() => void>();

function emit(): void {
  for (const listener of listeners) listener();
}

function persist(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(rules));
  } catch {
    /* almacenamiento no disponible */
  }
}

export function getNotificationSettings(): NotificationRule[] {
  return rules;
}

export function useNotificationSettings(): NotificationRule[] {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getNotificationSettings,
    getNotificationSettings
  );
}

export function updateNotificationSettings(next: NotificationRule[]): void {
  rules = normalize(next);
  persist();
  emit();
}

export function getNotificationRule(id: string): NotificationRule | undefined {
  return rules.find((rule) => rule.id === id);
}

export function resetNotificationSettings(): void {
  rules = cloneRules();
  persist();
  emit();
}
