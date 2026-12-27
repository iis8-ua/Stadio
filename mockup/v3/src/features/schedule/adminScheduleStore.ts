import { useSyncExternalStore } from "react";

export type AdminScheduleType = "internal" | "meeting" | "other";

export interface AdminScheduleActivity {
  id: string;
  title: string;
  type: AdminScheduleType;
  employeeIds: string[];
  date: string;
  start: string;
  end: string;
  location: string;
  description: string;
  observations: string;
  createdAt: string;
}

const STORAGE_KEY = "stadio.adminSchedule.v1";

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object";
}

function normalize(value: unknown): AdminScheduleActivity[] {
  if (!Array.isArray(value)) return [];
  return value.filter(isRecord).flatMap((raw) => {
    if (typeof raw.id !== "string" || typeof raw.title !== "string" || typeof raw.date !== "string") return [];
    if (typeof raw.start !== "string" || typeof raw.end !== "string") return [];
    if (!Array.isArray(raw.employeeIds)) return [];
    return [{
      id: raw.id,
      title: raw.title,
      type: raw.type === "meeting" || raw.type === "other" ? raw.type : "internal",
      employeeIds: raw.employeeIds.filter((id): id is string => typeof id === "string"),
      date: raw.date,
      start: raw.start,
      end: raw.end,
      location: typeof raw.location === "string" ? raw.location : "",
      description: typeof raw.description === "string" ? raw.description : "",
      observations: typeof raw.observations === "string" ? raw.observations : "",
      createdAt: typeof raw.createdAt === "string" ? raw.createdAt : new Date().toISOString(),
    }];
  });
}

function read(): AdminScheduleActivity[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? normalize(JSON.parse(raw) as unknown) : [];
  } catch {
    return [];
  }
}

let activities: AdminScheduleActivity[] = read();
const listeners = new Set<() => void>();

function emit(): void {
  listeners.forEach((listener) => listener());
}

function persist(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(activities));
  } catch {
    /* almacenamiento no disponible */
  }
}

export function getAdminScheduleActivities(): AdminScheduleActivity[] {
  return activities;
}

export function useAdminScheduleActivities(): AdminScheduleActivity[] {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getAdminScheduleActivities,
    getAdminScheduleActivities
  );
}

export function saveAdminScheduleActivity(activity: AdminScheduleActivity): void {
  activities = activities.some((item) => item.id === activity.id)
    ? activities.map((item) => (item.id === activity.id ? activity : item))
    : [...activities, activity];
  persist();
  emit();
}

export function deleteAdminScheduleActivity(id: string): void {
  activities = activities.filter((item) => item.id !== id);
  persist();
  emit();
}

export function resetAdminScheduleActivities(): void {
  activities = [];
  persist();
  emit();
}

export const ADMIN_SCHEDULE_TYPE_LABEL: Record<AdminScheduleType, string> = {
  internal: "Tarea interna",
  meeting: "Reunión",
  other: "Otra actividad",
};
