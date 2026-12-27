import { useMemo, useSyncExternalStore } from "react";
import type { Incident } from "../../types";
import {
  getIncidentArea,
  INCIDENT_AREA_LABELS,
  isIncidentActive,
  isIncidentAddressedToRole,
} from "../facilities/incidents";
import { useIncidentState } from "../facilities/facilitiesStore";

/** Roles con acceso a la bandeja de notificaciones del centro. */
export type NotificationCenterRole = "admin" | "reception";

export type NotificationCenterType = "info" | "warning" | "success" | "error";

export const NOTIFICATION_CATEGORIES = [
  "incidents",
  "classes",
  "bookings",
  "sports",
  "system",
] as const;

export type NotificationCategory = (typeof NOTIFICATION_CATEGORIES)[number];

export const NOTIFICATION_CATEGORY_LABELS: Record<NotificationCategory, string> = {
  incidents: "Incidencias",
  classes: "Clases",
  bookings: "Reservas",
  sports: "Deportes",
  system: "Sistema",
};

export const NOTIFICATION_TYPE_LABELS: Record<NotificationCenterType, string> = {
  info: "Información",
  warning: "Aviso",
  success: "Éxito",
  error: "Urgente",
};

export interface CenterNotification {
  id: string;
  audienceRoles: NotificationCenterRole[];
  category: NotificationCategory;
  type: NotificationCenterType;
  title: string;
  description: string;
  detail: string;
  createdAt: string;
  /** Ruta interna relacionada con la notificación, si existe. */
  link?: string;
  /** Identificador de la entidad de origen (incidencia, reserva, ...). */
  sourceId?: string;
}

export interface CenterNotificationView extends CenterNotification {
  read: boolean;
  archived: boolean;
}

interface NotificationCenterState {
  /** Notificaciones añadidas dinámicamente por otras funcionalidades. */
  custom: CenterNotification[];
  readIds: string[];
  archivedIds: string[];
  removedIds: string[];
}

export interface AddCenterNotificationInput {
  id?: string;
  audienceRoles: NotificationCenterRole[];
  category: NotificationCategory;
  type: NotificationCenterType;
  title: string;
  description: string;
  detail: string;
  createdAt?: string;
  link?: string;
  sourceId?: string;
}

const STORAGE_KEY = "stadio.notificationCenter.v1";
const MAX_CUSTOM_NOTIFICATIONS = 100;
const NOTIFICATION_ROLES: NotificationCenterRole[] = ["admin", "reception"];
const NOTIFICATION_TYPES: NotificationCenterType[] = ["info", "warning", "success", "error"];

function minutesAgo(minutes: number): string {
  return new Date(Date.now() - minutes * 60_000).toISOString();
}

/**
 * Notificaciones de ejemplo de la bandeja de administración y recepción.
 * Las incidencias activas se añaden dinámicamente desde el store de instalaciones.
 */
export const CENTER_NOTIFICATION_SEEDS: CenterNotification[] = [
  {
    id: "center-seed-class-full",
    audienceRoles: ["admin", "reception"],
    category: "classes",
    type: "warning",
    title: "Clase completa: Spinning 19:00",
    description: "La sesión de Spinning de las 19:00 ha alcanzado el 100% de su capacidad.",
    detail:
      "La sesión de Spinning de las 19:00 ha completado todas sus plazas. Si algún cliente solicita asistir, revisa la disponibilidad de otras sesiones o valora abrir una nueva plaza con coordinación.",
    createdAt: minutesAgo(25),
    link: "/admin/classes",
    sourceId: "spinning-19:00",
  },
  {
    id: "center-seed-pt-pending",
    audienceRoles: ["admin", "reception"],
    category: "bookings",
    type: "info",
    title: "Solicitud de entrenamiento personal pendiente",
    description: "Hay una solicitud de entrenamiento personal pendiente de confirmar.",
    detail:
      "Un cliente ha solicitado una sesión de entrenamiento personal con Carlos Ruiz. Revisa la solicitud en reservas para confirmar o rechazar el horario propuesto.",
    createdAt: minutesAgo(120),
    link: "/admin/bookings",
    sourceId: "personal-training-pending",
  },
  {
    id: "center-seed-padel-booking",
    audienceRoles: ["admin", "reception"],
    category: "sports",
    type: "success",
    title: "Nueva reserva de pista de pádel",
    description: "Se ha confirmado una reserva de la Pista 1 para hoy.",
    detail:
      "La reserva de la Pista 1 ha quedado confirmada y pagada. La instalación aparece ocupada en el calendario durante la franja reservada.",
    createdAt: minutesAgo(240),
    link: "/admin/sports",
    sourceId: "facility-padel-1",
  },
  {
    id: "center-seed-class-cancelled",
    audienceRoles: ["admin", "reception"],
    category: "classes",
    type: "warning",
    title: "Cancelación de reserva en clase",
    description: "Una clienta ha cancelado su plaza en Pilates del miércoles.",
    detail:
      "La plaza queda de nuevo disponible para la clase de Pilates del miércoles. Los clientes en lista de espera o interesados pueden reservarla desde la app.",
    createdAt: minutesAgo(900),
    link: "/admin/classes",
    sourceId: "pilates-cancelled",
  },
  {
    id: "center-seed-new-client",
    audienceRoles: ["admin", "reception"],
    category: "system",
    type: "info",
    title: "Nuevo cliente registrado",
    description: "Se ha creado una cuenta de cliente en la aplicación.",
    detail:
      "El alta del cliente se ha completado correctamente y el correo de acceso ha sido enviado. Puedes consultar su ficha desde la sección de clientes.",
    createdAt: minutesAgo(2880),
    link: "/admin/clients",
    sourceId: "client-onboarding",
  },
];

function emptyState(): NotificationCenterState {
  return { custom: [], readIds: [], archivedIds: [], removedIds: [] };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function normalizeNotification(value: unknown): CenterNotification | null {
  if (!isRecord(value)) return null;
  const id = value.id;
  const title = value.title;
  const description = value.description;
  const detail = value.detail;
  const createdAt = value.createdAt;
  const category = value.category;
  const type = value.type;
  const audienceRoles = value.audienceRoles;

  if (
    typeof id !== "string" ||
    typeof title !== "string" ||
    typeof description !== "string" ||
    typeof detail !== "string" ||
    typeof createdAt !== "string" ||
    !NOTIFICATION_CATEGORIES.includes(category as NotificationCategory) ||
    !NOTIFICATION_TYPES.includes(type as NotificationCenterType) ||
    !Array.isArray(audienceRoles)
  ) {
    return null;
  }

  const roles = audienceRoles.filter(
    (role): role is NotificationCenterRole =>
      typeof role === "string" && (NOTIFICATION_ROLES as string[]).includes(role)
  );
  if (roles.length === 0) return null;

  return {
    id,
    audienceRoles: [...new Set(roles)],
    category: category as NotificationCategory,
    type: type as NotificationCenterType,
    title,
    description,
    detail,
    createdAt,
    ...(typeof value.link === "string" ? { link: value.link } : {}),
    ...(typeof value.sourceId === "string" ? { sourceId: value.sourceId } : {}),
  };
}

function normalizeStringList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter((item): item is string => typeof item === "string"))];
}

function normalizeState(value: unknown): NotificationCenterState {
  if (!isRecord(value)) return emptyState();
  const custom = Array.isArray(value.custom)
    ? value.custom
        .map(normalizeNotification)
        .filter((item): item is CenterNotification => item !== null)
    : [];
  return {
    custom,
    readIds: normalizeStringList(value.readIds),
    archivedIds: normalizeStringList(value.archivedIds),
    removedIds: normalizeStringList(value.removedIds),
  };
}

function read(): NotificationCenterState {
  if (typeof window === "undefined") return emptyState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyState();
    return normalizeState(JSON.parse(raw) as unknown);
  } catch {
    return emptyState();
  }
}

let state: NotificationCenterState = read();
const listeners = new Set<() => void>();

function persist(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* almacenamiento no disponible */
  }
}

function emit(): void {
  listeners.forEach((listener) => listener());
}

function update(updater: (current: NotificationCenterState) => NotificationCenterState): void {
  state = updater(state);
  persist();
  emit();
}

export function subscribeNotificationCenter(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getNotificationCenterState(): NotificationCenterState {
  return state;
}

const INCIDENT_MONTHS: Record<string, number> = {
  ene: 0,
  feb: 1,
  mar: 2,
  abr: 3,
  may: 4,
  jun: 5,
  jul: 6,
  ago: 7,
  sep: 8,
  oct: 9,
  nov: 10,
  dic: 11,
};

/** Convierte la fecha textual de una incidencia ("05 Sep 2026") a ISO local. */
function incidentDateToIso(value: string): string {
  const match = value.trim().match(/^(\d{1,2})\s+([A-Za-zÁÉÍÓÚáéíóú]{3,})\s+(\d{4})$/);
  if (match) {
    const day = Number(match[1]);
    const month = INCIDENT_MONTHS[match[2].slice(0, 3).toLowerCase()];
    const year = Number(match[3]);
    if (Number.isFinite(day) && month !== undefined && Number.isFinite(year)) {
      return new Date(year, month, day, 12, 0, 0).toISOString();
    }
  }
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? new Date().toISOString() : parsed.toISOString();
}

function incidentNotification(
  incident: Incident,
  role: NotificationCenterRole
): CenterNotification {
  const type: NotificationCenterType =
    incident.severity === "Crítica" || incident.severity === "Alta"
      ? "error"
      : incident.severity === "Media"
        ? "warning"
        : "info";

  return {
    id: `incident-${incident.id}`,
    audienceRoles: ["admin", "reception"],
    category: "incidents",
    type,
    title: `Incidencia ${incident.severity.toLowerCase()}: ${incident.title}`,
    description: `${incident.title} · ${incident.location}`,
    detail: `${incident.description} Área: ${
      INCIDENT_AREA_LABELS[getIncidentArea(incident)]
    }. Estado: ${incident.status}. Revisa el estado de la instalación y actualiza la incidencia cuando se resuelva.`,
    createdAt: incidentDateToIso(incident.date),
    ...(role === "admin" ? { link: "/admin/facilities" } : {}),
    sourceId: incident.id,
  };
}

function buildNotifications(
  role: NotificationCenterRole,
  current: NotificationCenterState,
  incidents: Incident[]
): CenterNotificationView[] {
  const removed = new Set(current.removedIds);
  const read = new Set(current.readIds);
  const archived = new Set(current.archivedIds);

  const base = [...CENTER_NOTIFICATION_SEEDS, ...current.custom].filter(
    (notification) => notification.audienceRoles.includes(role)
  );
  const incidentItems = incidents
    .filter((incident) => isIncidentActive(incident))
    .filter((incident) => isIncidentAddressedToRole(incident, role))
    .map((incident) => incidentNotification(incident, role));

  const byId = new Map<string, CenterNotification>();
  for (const notification of [...incidentItems, ...base]) {
    if (!byId.has(notification.id)) byId.set(notification.id, notification);
  }

  return [...byId.values()]
    .filter((notification) => !removed.has(notification.id))
    .map((notification) => ({
      ...notification,
      read: read.has(notification.id),
      archived: archived.has(notification.id),
    }))
    .sort((a, b) => {
      const aTime = new Date(a.createdAt).getTime();
      const bTime = new Date(b.createdAt).getTime();
      const safeA = Number.isNaN(aTime) ? 0 : aTime;
      const safeB = Number.isNaN(bTime) ? 0 : bTime;
      return safeB - safeA || a.title.localeCompare(b.title, "es");
    });
}

export function getCenterNotifications(
  role: NotificationCenterRole,
  incidents: Incident[] = []
): CenterNotificationView[] {
  return buildNotifications(role, state, incidents);
}

export function markNotificationRead(id: string): void {
  if (state.readIds.includes(id)) return;
  update((current) => ({ ...current, readIds: [...current.readIds, id] }));
}

export function markNotificationUnread(id: string): void {
  if (!state.readIds.includes(id)) return;
  update((current) => ({
    ...current,
    readIds: current.readIds.filter((item) => item !== id),
  }));
}

export function markAllNotificationsRead(
  role: NotificationCenterRole,
  incidents: Incident[] = []
): void {
  const ids = buildNotifications(role, state, incidents).map((notification) => notification.id);
  const currentRead = new Set(state.readIds);
  let changed = false;
  for (const id of ids) {
    if (!currentRead.has(id)) {
      currentRead.add(id);
      changed = true;
    }
  }
  if (!changed) return;
  update((current) => ({ ...current, readIds: [...currentRead] }));
}

export function archiveNotification(id: string): void {
  if (state.archivedIds.includes(id)) return;
  update((current) => ({ ...current, archivedIds: [...current.archivedIds, id] }));
}

export function restoreNotification(id: string): void {
  if (!state.archivedIds.includes(id)) return;
  update((current) => ({
    ...current,
    archivedIds: current.archivedIds.filter((item) => item !== id),
  }));
}

export function removeNotification(id: string): void {
  if (state.removedIds.includes(id)) return;
  update((current) => ({
    ...current,
    removedIds: [...new Set([...current.removedIds, id])],
    readIds: current.readIds.filter((item) => item !== id),
    archivedIds: current.archivedIds.filter((item) => item !== id),
  }));
}

export function addCenterNotification(input: AddCenterNotificationInput): CenterNotification {
  const notification: CenterNotification = {
    ...input,
    id: input.id ?? `center-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    createdAt: input.createdAt ?? new Date().toISOString(),
  };
  update((current) => ({
    ...current,
    custom: [notification, ...current.custom].slice(0, MAX_CUSTOM_NOTIFICATIONS),
    removedIds: current.removedIds.filter((id) => id !== notification.id),
  }));
  return notification;
}

export function formatNotificationTime(value: string, now: Date = new Date()): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const diff = now.getTime() - date.getTime();
  if (diff < 0) {
    return date.toLocaleDateString("es-ES", { day: "2-digit", month: "short", year: "numeric" });
  }
  if (diff < 60_000) return "Ahora mismo";
  if (diff < 3_600_000) return `Hace ${Math.max(1, Math.floor(diff / 60_000))} min`;
  if (diff < 86_400_000) return `Hace ${Math.max(1, Math.floor(diff / 3_600_000))} h`;
  return date.toLocaleDateString("es-ES", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

/** Restablece el store en pruebas. */
export function resetNotificationCenter(): void {
  state = emptyState();
  persist();
  emit();
}

export function useNotificationCenterState(): NotificationCenterState {
  return useSyncExternalStore(
    subscribeNotificationCenter,
    getNotificationCenterState,
    getNotificationCenterState
  );
}

export function useCenterNotifications(
  role: NotificationCenterRole | null
): CenterNotificationView[] {
  const incidents = useIncidentState();
  const current = useNotificationCenterState();
  return useMemo(
    () => (role ? buildNotifications(role, current, incidents) : []),
    [role, current, incidents]
  );
}
