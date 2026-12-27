import { useSyncExternalStore } from "react";
import type { GymClass } from "../../types";

export interface ClassSessionOverride {
  time: string;
  duration: string;
  room: string;
  capacity: number;
  materials?: string[];
}

type ClassSessionOverrides = Record<string, ClassSessionOverride>;

const STORAGE_KEY = "stadio.classSessionOverrides.v1";

function normalize(value: unknown): ClassSessionOverrides {
  if (!value || typeof value !== "object") return {};
  const result: ClassSessionOverrides = {};
  for (const [id, raw] of Object.entries(value as Record<string, unknown>)) {
    if (!raw || typeof raw !== "object") continue;
    const item = raw as Partial<ClassSessionOverride>;
    if (
      typeof item.time !== "string" ||
      typeof item.duration !== "string" ||
      typeof item.room !== "string" ||
      typeof item.capacity !== "number"
    ) {
      continue;
    }
    result[id] = {
      time: item.time,
      duration: item.duration,
      room: item.room,
      capacity: item.capacity,
      materials: Array.isArray(item.materials)
        ? item.materials.filter((material): material is string => typeof material === "string")
        : undefined,
    };
  }
  return result;
}

function readOverrides(): ClassSessionOverrides {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? normalize(JSON.parse(raw) as unknown) : {};
  } catch {
    return {};
  }
}

let overrides: ClassSessionOverrides = readOverrides();
const listeners = new Set<() => void>();

function emit(): void {
  listeners.forEach((listener) => listener());
}

function persist(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(overrides));
  } catch {
    /* almacenamiento no disponible */
  }
}

export function subscribeClassSessionOverrides(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getClassSessionOverrides(): ClassSessionOverrides {
  return overrides;
}

export function useClassSessionOverrides(): ClassSessionOverrides {
  return useSyncExternalStore(
    subscribeClassSessionOverrides,
    getClassSessionOverrides,
    getClassSessionOverrides
  );
}

export function saveClassSessionOverride(
  classId: string,
  override: ClassSessionOverride
): void {
  const normalized: ClassSessionOverride = {
    time: override.time.trim(),
    duration: override.duration.trim(),
    room: override.room.trim(),
    capacity: override.capacity,
    materials: override.materials ? [...override.materials] : undefined,
  };
  overrides = { ...overrides, [classId]: normalized };
  persist();
  emit();
}

export function applyClassSessionOverrides(
  classes: GymClass[],
  current: ClassSessionOverrides = overrides
): GymClass[] {
  return classes.map((gymClass) => {
    const override = current[gymClass.id];
    if (!override) return gymClass;
    return {
      ...gymClass,
      time: override.time,
      duration: override.duration,
      room: override.room,
      capacity: override.capacity,
      materials: override.materials ?? gymClass.materials,
    };
  });
}

export function resetClassSessionOverrides(): void {
  overrides = {};
  persist();
  emit();
}
