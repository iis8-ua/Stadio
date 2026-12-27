import { useSyncExternalStore } from "react";

export type ClientNotificationType = "info" | "warning" | "success" | "error";
export type ClientNotificationKind = "sport_relocation" | "personal_training_status";

export interface ClientNotification {
  id: string;
  ownerId: string;
  kind: ClientNotificationKind;
  title: string;
  description: string;
  detail: string;
  type: ClientNotificationType;
  createdAt: string;
  read: boolean;
}

const STORAGE_KEY = "stadio.clientNotifications.v1";
const MAX_NOTIFICATIONS = 100;

function normalizeNotification(value: unknown): ClientNotification | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Partial<ClientNotification>;
  const valid =
    typeof raw.id === "string" &&
    typeof raw.ownerId === "string" &&
    (raw.kind === "sport_relocation" || raw.kind === "personal_training_status") &&
    typeof raw.title === "string" &&
    typeof raw.description === "string" &&
    typeof raw.detail === "string" &&
    (raw.type === "info" ||
      raw.type === "warning" ||
      raw.type === "success" ||
      raw.type === "error") &&
    typeof raw.createdAt === "string" &&
    typeof raw.read === "boolean";
  return valid ? (raw as ClientNotification) : null;
}

function read(): ClientNotification[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map(normalizeNotification)
      .filter((item): item is ClientNotification => item !== null);
  } catch {
    return [];
  }
}

let notifications: ClientNotification[] = read();
const listeners = new Set<() => void>();

function persist(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(notifications));
  } catch {
    /* almacenamiento no disponible */
  }
}

function emit(): void {
  listeners.forEach((listener) => listener());
}

function commit(next: ClientNotification[]): void {
  notifications = next.slice(0, MAX_NOTIFICATIONS);
  persist();
  emit();
}

export function subscribeClientNotifications(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getClientNotifications(): ClientNotification[] {
  return notifications;
}

export function getClientNotificationsForOwner(ownerId: string): ClientNotification[] {
  return notifications.filter((notification) => notification.ownerId === ownerId);
}

export function useClientNotifications(): ClientNotification[] {
  return useSyncExternalStore(
    subscribeClientNotifications,
    getClientNotifications,
    getClientNotifications
  );
}

export function addClientNotification(
  input: Omit<ClientNotification, "id" | "createdAt" | "read">
): ClientNotification {
  const notification: ClientNotification = {
    ...input,
    id: `client-notif-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    createdAt: new Date().toISOString(),
    read: false,
  };
  commit([notification, ...notifications]);
  return notification;
}
