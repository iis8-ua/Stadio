import { useSyncExternalStore } from "react";

export type StaffNotificationType = "info" | "warning" | "success" | "error";
export type StaffNotificationKind = "personal_session" | "checkup_session";

export interface StaffNotification {
  id: string;
  employeeId: string;
  kind: StaffNotificationKind;
  title: string;
  description: string;
  detail: string;
  type: StaffNotificationType;
  createdAt: string;
  read: boolean;
}

const STORAGE_KEY = "stadio.staffNotifications.v1";
const MAX_NOTIFICATIONS = 100;

function normalizeNotification(value: unknown): StaffNotification | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Partial<StaffNotification>;
  const valid =
    typeof raw.id === "string" &&
    typeof raw.employeeId === "string" &&
    (raw.kind === "personal_session" || raw.kind === "checkup_session") &&
    typeof raw.title === "string" &&
    typeof raw.description === "string" &&
    typeof raw.detail === "string" &&
    (raw.type === "info" ||
      raw.type === "warning" ||
      raw.type === "success" ||
      raw.type === "error") &&
    typeof raw.createdAt === "string" &&
    typeof raw.read === "boolean";
  return valid ? (raw as StaffNotification) : null;
}

function read(): StaffNotification[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map(normalizeNotification)
      .filter((item): item is StaffNotification => item !== null);
  } catch {
    return [];
  }
}

let notifications: StaffNotification[] = read();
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

function commit(next: StaffNotification[]): void {
  notifications = next.slice(0, MAX_NOTIFICATIONS);
  persist();
  emit();
}

export function subscribeStaffNotifications(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getStaffNotifications(): StaffNotification[] {
  return notifications;
}

export function getStaffNotificationsForEmployee(employeeId: string): StaffNotification[] {
  return notifications.filter((notification) => notification.employeeId === employeeId);
}

export function useStaffNotifications(): StaffNotification[] {
  return useSyncExternalStore(
    subscribeStaffNotifications,
    getStaffNotifications,
    getStaffNotifications
  );
}

export function addStaffNotification(
  input: Omit<StaffNotification, "id" | "createdAt" | "read">
): StaffNotification {
  const notification: StaffNotification = {
    ...input,
    id: `staff-notif-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    createdAt: new Date().toISOString(),
    read: false,
  };
  commit([notification, ...notifications]);
  return notification;
}
