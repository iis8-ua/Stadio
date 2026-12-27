import { useSyncExternalStore } from "react";
import type { NotificationCenterType } from "./notificationCenter";
import { getBroadcastState } from "./broadcasts";

export interface NotificationTypeDefinition {
  id: string;
  name: string;
  /** Estilo visual con el que se muestra la notificación. */
  variant: NotificationCenterType;
  createdAt?: string;
}

export const DEFAULT_NOTIFICATION_TYPES: NotificationTypeDefinition[] = [
  { id: "info", name: "Información", variant: "info" },
  { id: "warning", name: "Aviso", variant: "warning" },
  { id: "success", name: "Éxito", variant: "success" },
  { id: "error", name: "Urgente", variant: "error" },
];

const STORAGE_KEY = "stadio.notificationTypes.v2";
const VARIANTS: NotificationCenterType[] = ["info", "warning", "success", "error"];

function cloneDefaults(): NotificationTypeDefinition[] {
  return DEFAULT_NOTIFICATION_TYPES.map((type) => ({ ...type }));
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function normalizeType(value: unknown): NotificationTypeDefinition | null {
  if (!isRecord(value)) return null;
  if (typeof value.id !== "string" || typeof value.name !== "string") return null;
  const id = value.id.trim();
  const rawName = value.name.trim();
  // Migración del nombre base antiguo "Incidencia" (repetía la categoría).
  const name = id === "error" && rawName === "Incidencia" ? "Urgente" : rawName;
  if (!id || !name) return null;
  const variant = VARIANTS.includes(value.variant as NotificationCenterType)
    ? (value.variant as NotificationCenterType)
    : "info";
  return {
    id,
    name,
    variant,
    ...(typeof value.createdAt === "string" ? { createdAt: value.createdAt } : {}),
  };
}

function read(): NotificationTypeDefinition[] {
  if (typeof window === "undefined") return cloneDefaults();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return cloneDefaults();
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return cloneDefaults();
    const types = parsed
      .map(normalizeType)
      .filter((item): item is NotificationTypeDefinition => item !== null);
    return types.length > 0 ? types : cloneDefaults();
  } catch {
    return cloneDefaults();
  }
}

let types: NotificationTypeDefinition[] = read();
const listeners = new Set<() => void>();

function emit(): void {
  listeners.forEach((listener) => listener());
}

function persist(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(types));
  } catch {
    /* almacenamiento no disponible */
  }
}

function commit(next: NotificationTypeDefinition[]): void {
  types = next;
  persist();
  emit();
}

export function subscribeNotificationTypes(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getNotificationTypes(): NotificationTypeDefinition[] {
  return types;
}

export function useNotificationTypes(): NotificationTypeDefinition[] {
  return useSyncExternalStore(
    subscribeNotificationTypes,
    getNotificationTypes,
    getNotificationTypes
  );
}

export function findNotificationType(id: string): NotificationTypeDefinition | undefined {
  return types.find((type) => type.id === id);
}

function normalizeLabel(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function slugify(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function validateName(name: string, ignoreId?: string): string | null {
  const clean = name.trim();
  if (clean.length < 2) return "El nombre debe tener al menos 2 caracteres.";
  if (clean.length > 40) return "El nombre no puede superar 40 caracteres.";
  if (
    types.some(
      (type) =>
        type.id !== ignoreId && normalizeLabel(type.name) === normalizeLabel(clean)
    )
  ) {
    return "Ya existe un tipo de notificación con ese nombre.";
  }
  return null;
}

export type NotificationTypeResult =
  | { ok: true; type: NotificationTypeDefinition }
  | { ok: false; error: string };

export function createNotificationType(
  name: string,
  variant: NotificationCenterType = "info"
): NotificationTypeResult {
  const error = validateName(name);
  if (error) return { ok: false, error };
  const clean = name.trim();

  const base = slugify(clean) || "tipo";
  let id = `type-${base}`;
  let suffix = 2;
  while (types.some((type) => type.id === id)) {
    id = `type-${base}-${suffix}`;
    suffix += 1;
  }

  const type: NotificationTypeDefinition = {
    id,
    name: clean,
    variant: VARIANTS.includes(variant) ? variant : "info",
    createdAt: new Date().toISOString(),
  };
  commit([...types, type]);
  return { ok: true, type };
}

export function updateNotificationType(
  id: string,
  name: string,
  variant?: NotificationCenterType
): { ok: true } | { ok: false; error: string } {
  if (!types.some((type) => type.id === id)) {
    return { ok: false, error: "El tipo de notificación no existe." };
  }
  const error = validateName(name, id);
  if (error) return { ok: false, error };
  if (variant !== undefined && !VARIANTS.includes(variant)) {
    return { ok: false, error: "Selecciona un estilo visual válido." };
  }

  commit(
    types.map((type) =>
      type.id === id
        ? { ...type, name: name.trim(), ...(variant ? { variant } : {}) }
        : type
    )
  );
  return { ok: true };
}

export function notificationTypeUsage(id: string): number {
  return getBroadcastState().broadcasts.filter((broadcast) => broadcast.type === id).length;
}

export function deleteNotificationType(
  id: string
): { ok: true } | { ok: false; error: string } {
  if (!types.some((type) => type.id === id)) {
    return { ok: false, error: "El tipo de notificación no existe." };
  }
  const usage = notificationTypeUsage(id);
  if (usage > 0) {
    return {
      ok: false,
      error: `No se puede eliminar: hay ${usage} ${
        usage === 1 ? "notificación asociada" : "notificaciones asociadas"
      }.`,
    };
  }
  if (types.length <= 1) {
    return { ok: false, error: "Debe existir al menos un tipo de notificación." };
  }
  commit(types.filter((type) => type.id !== id));
  return { ok: true };
}

/** Restablece los tipos base en pruebas. */
export function resetNotificationTypes(): void {
  commit(cloneDefaults());
}
