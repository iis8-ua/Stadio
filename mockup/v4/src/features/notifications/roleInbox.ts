import { useMemo, useSyncExternalStore } from "react";
import type { Incident, Role, TrainerProfile } from "../../types";
import { notifications as staticNotifications } from "../../data/notifications";
import { getIncidentState, useIncidentState } from "../facilities/facilitiesStore";
import {
  getIncidentArea,
  INCIDENT_AREA_LABELS,
  isIncidentActive,
  isIncidentAddressedToRole,
} from "../facilities/incidents";
import {
  getNotificationSettings,
  useNotificationSettings,
  type NotificationRule,
} from "../settings/notificationSettings";
import {
  getClientNotifications,
  useClientNotifications,
  type ClientNotification,
} from "./clientNotifications";
import {
  getStaffNotifications,
  useStaffNotifications,
  type StaffNotification,
} from "./staffNotifications";
import {
  getBroadcastState,
  getBroadcastsForViewer,
  markAllBroadcastsRead,
  markBroadcastRead,
  markBroadcastUnread,
  useBroadcastsForViewer,
  type BroadcastNotificationView,
} from "./broadcasts";
import { findNotificationType } from "./notificationTypes";
import type { NotificationCenterType } from "./notificationCenter";

export type RoleInboxCategory =
  | "announcements"
  | "incidents"
  | "classes"
  | "bookings"
  | "sports"
  | "training";

export const ROLE_INBOX_CATEGORIES: RoleInboxCategory[] = [
  "announcements",
  "incidents",
  "classes",
  "bookings",
  "sports",
  "training",
];

export const ROLE_INBOX_CATEGORY_LABELS: Record<RoleInboxCategory, string> = {
  announcements: "Comunicados",
  incidents: "Incidencias",
  classes: "Clases",
  bookings: "Reservas",
  sports: "Deportes",
  training: "Entrenamiento",
};

export type RoleInboxSource = "broadcast" | "incident" | "client" | "staff" | "static";

export interface RoleInboxItem {
  id: string;
  category: RoleInboxCategory;
  type: NotificationCenterType;
  typeLabel?: string;
  title: string;
  description: string;
  detail: string;
  createdAt: string;
  link?: string;
  read: boolean;
  archived: boolean;
  source: RoleInboxSource;
}

interface RoleInboxState {
  readBy: Record<string, string[]>;
  unreadBy: Record<string, string[]>;
  archivedBy: Record<string, string[]>;
  removedBy: Record<string, string[]>;
}

interface InboxDeps {
  broadcasts: BroadcastNotificationView[];
  incidents: Incident[];
  clientNotifications: ClientNotification[];
  staffNotifications: StaffNotification[];
  settings: NotificationRule[];
}

interface RawInboxItem {
  id: string;
  category: RoleInboxCategory;
  type: NotificationCenterType;
  typeLabel?: string;
  title: string;
  description: string;
  detail: string;
  createdAt: string;
  link?: string;
  source: RoleInboxSource;
  sourceRead?: boolean;
  broadcastRead?: boolean;
}

const STORAGE_KEY = "stadio.roleInbox.v1";

function emptyState(): RoleInboxState {
  return { readBy: {}, unreadBy: {}, archivedBy: {}, removedBy: {} };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function normalizeMap(value: unknown): Record<string, string[]> {
  if (!isRecord(value)) return {};
  const output: Record<string, string[]> = {};
  for (const [key, ids] of Object.entries(value)) {
    if (!Array.isArray(ids)) continue;
    output[key] = [
      ...new Set(ids.filter((id): id is string => typeof id === "string")),
    ];
  }
  return output;
}

function normalizeState(value: unknown): RoleInboxState {
  if (!isRecord(value)) return emptyState();
  return {
    readBy: normalizeMap(value.readBy),
    unreadBy: normalizeMap(value.unreadBy),
    archivedBy: normalizeMap(value.archivedBy),
    removedBy: normalizeMap(value.removedBy),
  };
}

function read(): RoleInboxState {
  if (typeof window === "undefined") return emptyState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyState();
    return normalizeState(JSON.parse(raw) as unknown);
  } catch {
    return emptyState();
  }
}

let state: RoleInboxState = read();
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

function update(updater: (current: RoleInboxState) => RoleInboxState): void {
  state = updater(state);
  persist();
  emit();
}

function inboxKey(role: Role, viewerId: string): string {
  return `${role}:${viewerId}`;
}

function addId(
  map: Record<string, string[]>,
  key: string,
  id: string
): Record<string, string[]> {
  const current = map[key] ?? [];
  if (current.includes(id)) return map;
  return { ...map, [key]: [...current, id] };
}

function removeId(
  map: Record<string, string[]>,
  key: string,
  id: string
): Record<string, string[]> {
  const current = map[key] ?? [];
  if (!current.includes(id)) return map;
  return { ...map, [key]: current.filter((item) => item !== id) };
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

function incidentVariant(incident: Incident): NotificationCenterType {
  if (incident.severity === "Crítica" || incident.severity === "Alta") return "error";
  if (incident.severity === "Media") return "warning";
  return "info";
}

function staticCreatedAt(id: string): string {
  const minutes = id === "n2" ? 25 : 24 * 60;
  return new Date(Date.now() - minutes * 60_000).toISOString();
}

function buildRoleInboxItems(
  role: Role,
  viewerId: string,
  trainerProfile: TrainerProfile | null | undefined,
  deps: InboxDeps,
  current: RoleInboxState
): RoleInboxItem[] {
  void trainerProfile;
  const key = inboxKey(role, viewerId);
  const readIds = new Set(current.readBy[key] ?? []);
  const unreadIds = new Set(current.unreadBy[key] ?? []);
  const archivedIds = new Set(current.archivedBy[key] ?? []);
  const removedIds = new Set(current.removedBy[key] ?? []);
  const raw: RawInboxItem[] = [];

  for (const broadcast of deps.broadcasts) {
    const typeDefinition = findNotificationType(broadcast.type);
    raw.push({
      id: broadcast.id,
      category: "announcements",
      type: typeDefinition?.variant ?? "info",
      typeLabel: typeDefinition?.name ?? broadcast.type,
      title: broadcast.title,
      description: broadcast.description,
      detail: broadcast.detail,
      createdAt: broadcast.createdAt,
      source: "broadcast",
      broadcastRead: broadcast.read,
    });
  }

  const importantIncidents =
    deps.settings.find((rule) => rule.id === "importantIncidents")?.enabled ?? true;
  if (importantIncidents) {
    for (const incident of deps.incidents
      .filter((item) => isIncidentActive(item))
      .filter((item) => isIncidentAddressedToRole(item, role, trainerProfile))) {
      const client = role === "client";
      raw.push({
        id: `incident-${incident.id}`,
        category: "incidents",
        type: incidentVariant(incident),
        title: client
          ? incident.severity === "Crítica"
            ? "Aviso importante del gimnasio"
            : "Incidencia en instalaciones"
          : `Incidencia ${incident.severity.toLowerCase()}: ${incident.title}`,
        description: `${incident.title} · ${incident.location}`,
        detail: `${incident.description} Área: ${
          INCIDENT_AREA_LABELS[getIncidentArea(incident)]
        }. Estado: ${incident.status}.${
          client
            ? " Si tienes una reserva afectada, revisa la disponibilidad antes de acudir."
            : " Revisa el estado de la instalación y actualiza la incidencia cuando se resuelva."
        }`,
        createdAt: incidentDateToIso(incident.date),
        ...(role === "maintenance" ? { link: "/maintenance/incidents" } : {}),
        source: "incident",
        sourceRead: false,
      });
    }
  }

  if (role === "client") {
    for (const notification of deps.clientNotifications.filter(
      (item) => item.ownerId === viewerId
    )) {
      raw.push({
        id: notification.id,
        category:
          notification.kind === "sport_relocation" ? "sports" : "training",
        type: notification.type,
        title: notification.title,
        description: notification.description,
        detail: notification.detail,
        createdAt: notification.createdAt,
        link:
          notification.kind === "sport_relocation"
            ? "/client/reservations"
            : "/client/training",
        source: "client",
        sourceRead: notification.read,
      });
    }
  }

  if (role === "trainer") {
    for (const notification of deps.staffNotifications.filter(
      (item) => item.employeeId === viewerId
    )) {
      raw.push({
        id: notification.id,
        category:
          notification.kind === "personal_session" ? "training" : "bookings",
        type: notification.type,
        title: notification.title,
        description: notification.description,
        detail: notification.detail,
        createdAt: notification.createdAt,
        link: "/trainer/sessions",
        source: "staff",
        sourceRead: notification.read,
      });
    }
  }

  const classReminder =
    deps.settings.find((rule) => rule.id === "classReminder")?.enabled ?? true;
  if (classReminder && (role === "client" || role === "trainer")) {
    for (const notification of staticNotifications) {
      raw.push({
        id: notification.id,
        category: "classes",
        type: notification.type,
        title: notification.title,
        description: notification.description,
        detail: notification.detail,
        createdAt: staticCreatedAt(notification.id),
        source: "static",
        sourceRead: notification.read,
      });
    }
  }

  return raw
    .filter((item) => !removedIds.has(item.id))
    .map(({ sourceRead, broadcastRead, ...item }) => {
      let readItem = broadcastRead ?? sourceRead ?? false;
      if (readIds.has(item.id)) readItem = true;
      else if (unreadIds.has(item.id)) readItem = false;
      return {
        ...item,
        read: readItem,
        archived: archivedIds.has(item.id),
      };
    })
    .sort((a, b) => {
      const aTime = new Date(a.createdAt).getTime();
      const bTime = new Date(b.createdAt).getTime();
      const safeA = Number.isNaN(aTime) ? 0 : aTime;
      const safeB = Number.isNaN(bTime) ? 0 : bTime;
      return safeB - safeA || a.title.localeCompare(b.title, "es");
    });
}

export function subscribeRoleInbox(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getRoleInboxState(): RoleInboxState {
  return state;
}

export function getRoleInboxItems(
  role: Role | null,
  viewerId: string | null,
  trainerProfile?: TrainerProfile | null
): RoleInboxItem[] {
  if (!role || !viewerId) return [];
  return buildRoleInboxItems(
    role,
    viewerId,
    trainerProfile,
    {
      broadcasts: getBroadcastsForViewer(role, viewerId, trainerProfile),
      incidents: getIncidentState(),
      clientNotifications: getClientNotifications(),
      staffNotifications: getStaffNotifications(),
      settings: getNotificationSettings(),
    },
    state
  );
}

function isBroadcastNotification(id: string): boolean {
  return getBroadcastState().broadcasts.some((broadcast) => broadcast.id === id);
}

export function markRoleInboxItemRead(
  id: string,
  role: Role,
  viewerId: string
): void {
  if (isBroadcastNotification(id)) {
    markBroadcastRead(id, role, viewerId);
    return;
  }
  const key = inboxKey(role, viewerId);
  update((current) => ({
    ...current,
    readBy: addId(current.readBy, key, id),
    unreadBy: removeId(current.unreadBy, key, id),
  }));
}

export function markRoleInboxItemUnread(
  id: string,
  role: Role,
  viewerId: string
): void {
  if (isBroadcastNotification(id)) {
    markBroadcastUnread(id, role, viewerId);
    return;
  }
  const key = inboxKey(role, viewerId);
  update((current) => ({
    ...current,
    unreadBy: addId(current.unreadBy, key, id),
    readBy: removeId(current.readBy, key, id),
  }));
}

export function markAllRoleInboxRead(
  role: Role,
  viewerId: string,
  trainerProfile?: TrainerProfile | null
): void {
  markAllBroadcastsRead(role, viewerId, trainerProfile);
  const items = getRoleInboxItems(role, viewerId, trainerProfile).filter(
    (item) => item.source !== "broadcast" && !item.archived && !item.read
  );
  if (items.length === 0) return;
  const key = inboxKey(role, viewerId);
  update((current) => {
    let readBy = current.readBy;
    let unreadBy = current.unreadBy;
    for (const item of items) {
      readBy = addId(readBy, key, item.id);
      unreadBy = removeId(unreadBy, key, item.id);
    }
    return { ...current, readBy, unreadBy };
  });
}

export function archiveRoleInboxItem(
  id: string,
  role: Role,
  viewerId: string
): void {
  const key = inboxKey(role, viewerId);
  update((current) => ({
    ...current,
    archivedBy: addId(current.archivedBy, key, id),
  }));
}

export function restoreRoleInboxItem(
  id: string,
  role: Role,
  viewerId: string
): void {
  const key = inboxKey(role, viewerId);
  update((current) => ({
    ...current,
    archivedBy: removeId(current.archivedBy, key, id),
  }));
}

export function removeRoleInboxItem(
  id: string,
  role: Role,
  viewerId: string
): void {
  const key = inboxKey(role, viewerId);
  update((current) => ({
    ...current,
    removedBy: addId(current.removedBy, key, id),
    readBy: removeId(current.readBy, key, id),
    unreadBy: removeId(current.unreadBy, key, id),
    archivedBy: removeId(current.archivedBy, key, id),
  }));
}

export function resetRoleInbox(): void {
  state = emptyState();
  persist();
  emit();
}

export function useRoleInboxState(): RoleInboxState {
  return useSyncExternalStore(subscribeRoleInbox, getRoleInboxState, getRoleInboxState);
}

export function useRoleInbox(
  role: Role | null,
  viewerId: string | null,
  trainerProfile?: TrainerProfile | null
): RoleInboxItem[] {
  const broadcasts = useBroadcastsForViewer(role, viewerId, trainerProfile);
  const incidents = useIncidentState();
  const clientNotifications = useClientNotifications();
  const staffNotifications = useStaffNotifications();
  const settings = useNotificationSettings();
  const current = useRoleInboxState();
  return useMemo(() => {
    if (!role || !viewerId) return [];
    return buildRoleInboxItems(
      role,
      viewerId,
      trainerProfile,
      { broadcasts, incidents, clientNotifications, staffNotifications, settings },
      current
    );
  }, [
    role,
    viewerId,
    trainerProfile,
    broadcasts,
    incidents,
    clientNotifications,
    staffNotifications,
    settings,
    current,
  ]);
}
