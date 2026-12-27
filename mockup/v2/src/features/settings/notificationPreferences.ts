import { useSyncExternalStore } from "react";

/**
 * Preferencias de avisos del personal docente.
 *
 * La demo no envía notificaciones push reales: estos ajustes controlan los
 * avisos que se muestran dentro de la aplicación y se guardan en el navegador.
 */
export interface NotificationPreferences {
  /** Nuevas clases o sesiones asignadas. */
  assignments: boolean;
  /** Cambios o cancelaciones de sesiones. */
  scheduleChanges: boolean;
  /** Comunicaciones del administrador del centro. */
  adminMessages: boolean;
}

const STORAGE_KEY = "stadio.trainerNotificationPreferences";

const DEFAULTS: NotificationPreferences = {
  assignments: true,
  scheduleChanges: true,
  adminMessages: true,
};

function read(): NotificationPreferences {
  if (typeof window === "undefined") return { ...DEFAULTS };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) return { ...DEFAULTS, ...(JSON.parse(raw) as Partial<NotificationPreferences>) };
  } catch {
    /* almacenamiento no disponible */
  }
  return { ...DEFAULTS };
}

let preferences: NotificationPreferences = read();
const listeners = new Set<() => void>();

function emit(): void {
  for (const listener of listeners) listener();
}

function persist(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
  } catch {
    /* almacenamiento no disponible */
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getNotificationPreferences(): NotificationPreferences {
  return preferences;
}

export function updateNotificationPreferences(patch: Partial<NotificationPreferences>): void {
  preferences = { ...preferences, ...patch };
  persist();
  emit();
}

export function useNotificationPreferences(): NotificationPreferences {
  return useSyncExternalStore(subscribe, getNotificationPreferences, getNotificationPreferences);
}
