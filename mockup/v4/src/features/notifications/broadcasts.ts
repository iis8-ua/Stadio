import { useMemo, useSyncExternalStore } from "react";
import type { Role, TrainerProfile } from "../../types";
import { TRAINER_PROFILE_ORDER } from "../trainer/trainerProfiles";

/** Roles que pueden recibir notificaciones creadas desde administración. */
export type BroadcastAudienceRole = Role;

export const BROADCAST_ROLES: { id: BroadcastAudienceRole; label: string }[] = [
  { id: "client", label: "Clientes" },
  { id: "trainer", label: "Entrenadores" },
  { id: "maintenance", label: "Mantenimiento" },
  { id: "admin", label: "Administración" },
  { id: "reception", label: "Recepción" },
];

export const BROADCAST_ROLE_LABELS: Record<BroadcastAudienceRole, string> = {
  client: "Clientes",
  trainer: "Entrenadores",
  maintenance: "Mantenimiento",
  admin: "Administración",
  reception: "Recepción",
};

const BROADCAST_ROLE_IDS = BROADCAST_ROLES.map((role) => role.id);
export const ALL_TRAINER_PROFILES: TrainerProfile[] = [...TRAINER_PROFILE_ORDER];

export interface BroadcastNotification {
  id: string;
  audienceRoles: BroadcastAudienceRole[];
  /**
   * Si incluye el rol `trainer` y esta lista tiene elementos, la notificación
   * solo se entrega a los entrenadores con alguno de esos perfiles.
   */
  trainerProfiles?: TrainerProfile[];
  /** Id de un tipo de notificación definido en `notificationTypes`. */
  type: string;
  title: string;
  description: string;
  detail: string;
  createdAt: string;
  /** Etiqueta legible del emisor (Administración, Recepción...). */
  createdBy: string;
}

export interface BroadcastNotificationView extends BroadcastNotification {
  read: boolean;
}

export interface AddBroadcastInput {
  id?: string;
  audienceRoles: BroadcastAudienceRole[];
  trainerProfiles?: TrainerProfile[];
  type: string;
  title: string;
  description: string;
  detail?: string;
  createdAt?: string;
  createdBy: string;
}

interface BroadcastState {
  broadcasts: BroadcastNotification[];
  /** viewerKey -> ids de notificaciones leídas. */
  readBy: Record<string, string[]>;
}

const STORAGE_KEY = "stadio.broadcasts.v1";
const MAX_BROADCASTS = 100;

function emptyState(): BroadcastState {
  return { broadcasts: [], readBy: {} };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

export function broadcastReadKey(role: BroadcastAudienceRole, viewerId: string): string {
  return `${role}:${viewerId}`;
}

function normalizeBroadcast(value: unknown): BroadcastNotification | null {
  if (!isRecord(value)) return null;
  if (
    typeof value.id !== "string" ||
    typeof value.title !== "string" ||
    typeof value.description !== "string" ||
    typeof value.detail !== "string" ||
    typeof value.createdAt !== "string" ||
    typeof value.createdBy !== "string" ||
    typeof value.type !== "string" ||
    !value.type.trim() ||
    !Array.isArray(value.audienceRoles)
  ) {
    return null;
  }
  const roles = value.audienceRoles.filter(
    (role): role is BroadcastAudienceRole =>
      typeof role === "string" && (BROADCAST_ROLE_IDS as string[]).includes(role)
  );
  if (roles.length === 0) return null;
  const trainerProfiles = Array.isArray(value.trainerProfiles)
    ? value.trainerProfiles.filter(
        (profile): profile is TrainerProfile =>
          typeof profile === "string" &&
          (TRAINER_PROFILE_ORDER as string[]).includes(profile)
      )
    : [];
  return {
    id: value.id,
    audienceRoles: [...new Set(roles)],
    ...(trainerProfiles.length > 0
      ? { trainerProfiles: [...new Set(trainerProfiles)] }
      : {}),
    type: value.type,
    title: value.title,
    description: value.description,
    detail: value.detail,
    createdAt: value.createdAt,
    createdBy: value.createdBy,
  };
}

function normalizeState(value: unknown): BroadcastState {
  if (!isRecord(value)) return emptyState();
  const broadcasts = Array.isArray(value.broadcasts)
    ? value.broadcasts
        .map(normalizeBroadcast)
        .filter((item): item is BroadcastNotification => item !== null)
    : [];
  const readBy: Record<string, string[]> = {};
  if (isRecord(value.readBy)) {
    for (const [key, ids] of Object.entries(value.readBy)) {
      if (!Array.isArray(ids)) continue;
      readBy[key] = [...new Set(ids.filter((id): id is string => typeof id === "string"))];
    }
  }
  return { broadcasts, readBy };
}

function read(): BroadcastState {
  if (typeof window === "undefined") return emptyState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyState();
    return normalizeState(JSON.parse(raw) as unknown);
  } catch {
    return emptyState();
  }
}

let state: BroadcastState = read();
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

function update(updater: (current: BroadcastState) => BroadcastState): void {
  state = updater(state);
  persist();
  emit();
}

export function subscribeBroadcasts(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getBroadcastState(): BroadcastState {
  return state;
}

function buildBroadcastsForViewer(
  role: BroadcastAudienceRole | null,
  viewerId: string | null,
  trainerProfile: TrainerProfile | null | undefined,
  current: BroadcastState
): BroadcastNotificationView[] {
  if (!role || !viewerId) return [];
  const readIds = new Set(current.readBy[broadcastReadKey(role, viewerId)] ?? []);
  return current.broadcasts
    .filter((broadcast) => broadcast.audienceRoles.includes(role))
    .filter((broadcast) => {
      if (role !== "trainer") return true;
      const profiles = broadcast.trainerProfiles;
      if (!profiles || profiles.length === 0) return true;
      return Boolean(trainerProfile && profiles.includes(trainerProfile));
    })
    .map((broadcast) => ({
      ...broadcast,
      read: readIds.has(broadcast.id),
    }))
    .sort((a, b) => {
      const aTime = new Date(a.createdAt).getTime();
      const bTime = new Date(b.createdAt).getTime();
      const safeA = Number.isNaN(aTime) ? 0 : aTime;
      const safeB = Number.isNaN(bTime) ? 0 : bTime;
      return safeB - safeA;
    });
}

export function getBroadcastsForViewer(
  role: BroadcastAudienceRole | null,
  viewerId: string | null,
  trainerProfile?: TrainerProfile | null
): BroadcastNotificationView[] {
  return buildBroadcastsForViewer(role, viewerId, trainerProfile, state);
}

export function addBroadcast(input: AddBroadcastInput): BroadcastNotification {
  const trainerProfiles = input.trainerProfiles
    ? [...new Set(input.trainerProfiles)]
    : [];
  const broadcast: BroadcastNotification = {
    id: input.id ?? `broadcast-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    audienceRoles: [...new Set(input.audienceRoles)],
    ...(trainerProfiles.length > 0 ? { trainerProfiles } : {}),
    type: input.type,
    title: input.title.trim(),
    description: input.description.trim(),
    detail: (input.detail ?? input.description).trim(),
    createdAt: input.createdAt ?? new Date().toISOString(),
    createdBy: input.createdBy,
  };
  update((current) => ({
    ...current,
    broadcasts: [broadcast, ...current.broadcasts].slice(0, MAX_BROADCASTS),
  }));
  return broadcast;
}

export function deleteBroadcast(id: string): void {
  if (!state.broadcasts.some((broadcast) => broadcast.id === id)) return;
  update((current) => {
    const readBy: Record<string, string[]> = {};
    for (const [key, ids] of Object.entries(current.readBy)) {
      const filtered = ids.filter((item) => item !== id);
      if (filtered.length > 0) readBy[key] = filtered;
    }
    return {
      broadcasts: current.broadcasts.filter((broadcast) => broadcast.id !== id),
      readBy,
    };
  });
}

export function markBroadcastRead(
  id: string,
  role: BroadcastAudienceRole,
  viewerId: string
): void {
  const key = broadcastReadKey(role, viewerId);
  const currentIds = state.readBy[key] ?? [];
  if (currentIds.includes(id)) return;
  update((current) => ({
    ...current,
    readBy: {
      ...current.readBy,
      [key]: [...(current.readBy[key] ?? []), id],
    },
  }));
}

export function markBroadcastUnread(
  id: string,
  role: BroadcastAudienceRole,
  viewerId: string
): void {
  const key = broadcastReadKey(role, viewerId);
  const currentIds = state.readBy[key] ?? [];
  if (!currentIds.includes(id)) return;
  update((current) => ({
    ...current,
    readBy: {
      ...current.readBy,
      [key]: (current.readBy[key] ?? []).filter((item) => item !== id),
    },
  }));
}

export function markAllBroadcastsRead(
  role: BroadcastAudienceRole,
  viewerId: string,
  trainerProfile?: TrainerProfile | null
): void {
  const ids = buildBroadcastsForViewer(role, viewerId, trainerProfile, state).map(
    (item) => item.id
  );
  if (ids.length === 0) return;
  const key = broadcastReadKey(role, viewerId);
  const existing = new Set(state.readBy[key] ?? []);
  let changed = false;
  for (const id of ids) {
    if (!existing.has(id)) {
      existing.add(id);
      changed = true;
    }
  }
  if (!changed) return;
  update((current) => ({
    ...current,
    readBy: { ...current.readBy, [key]: [...existing] },
  }));
}

/** Número de lecturas registradas (útil en la lista de enviadas). */
export function countBroadcastReads(id: string, current: BroadcastState = state): number {
  return Object.values(current.readBy).filter((ids) => ids.includes(id)).length;
}

/** Restablece el store en pruebas. */
export function resetBroadcasts(): void {
  state = emptyState();
  persist();
  emit();
}

export function useBroadcastState(): BroadcastState {
  return useSyncExternalStore(subscribeBroadcasts, getBroadcastState, getBroadcastState);
}

export function useBroadcastsForViewer(
  role: BroadcastAudienceRole | null,
  viewerId: string | null,
  trainerProfile?: TrainerProfile | null
): BroadcastNotificationView[] {
  const current = useBroadcastState();
  return useMemo(
    () => buildBroadcastsForViewer(role, viewerId, trainerProfile, current),
    [role, viewerId, trainerProfile, current]
  );
}
