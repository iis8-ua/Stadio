import { useSyncExternalStore } from "react";
import {
  classSessions as seedClassSessions,
  classTypes as seedClassTypes,
} from "../../data/classes";
import type { ClassSession, ClassType } from "../../types";

export interface ClassAdminState {
  types: ClassType[];
  sessions: ClassSession[];
}

const STORAGE_KEY = "stadio.classesAdmin.v1";

function cloneType(type: ClassType): ClassType {
  return { ...type, materials: type.materials ? [...type.materials] : undefined };
}

function cloneSession(session: ClassSession): ClassSession {
  return { ...session, materials: session.materials ? [...session.materials] : undefined };
}

const initialTypes: ClassType[] = seedClassTypes.map(cloneType);
const initialSessions: ClassSession[] = seedClassSessions.map(cloneSession);

function isClassType(value: unknown): value is ClassType {
  if (!value || typeof value !== "object") return false;
  const item = value as Partial<ClassType>;
  return typeof item.id === "string" && typeof item.name === "string";
}

function isClassSession(value: unknown): value is ClassSession {
  if (!value || typeof value !== "object") return false;
  const item = value as Partial<ClassSession>;
  return (
    typeof item.id === "string" &&
    typeof item.classTypeId === "string" &&
    typeof item.date === "string" &&
    typeof item.time === "string" &&
    typeof item.duration === "string" &&
    typeof item.trainer === "string" &&
    typeof item.room === "string" &&
    typeof item.capacity === "number"
  );
}

function normalizeState(value: unknown): ClassAdminState | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as { types?: unknown; sessions?: unknown };
  if (!Array.isArray(raw.types) || !Array.isArray(raw.sessions)) return null;
  const types = raw.types.filter(isClassType).map((type) => ({
    ...type,
    description: typeof type.description === "string" ? type.description : "",
    defaultDuration: type.defaultDuration ?? "45 min",
    defaultCapacity: type.defaultCapacity ?? 20,
    materials: Array.isArray(type.materials)
      ? type.materials.filter((material): material is string => typeof material === "string")
      : undefined,
    active: type.active !== false,
  }));
  const sessions = raw.sessions.filter(isClassSession).map((session) => ({
    ...session,
    booked: typeof session.booked === "number" ? session.booked : 0,
    materials: Array.isArray(session.materials)
      ? session.materials.filter((material): material is string => typeof material === "string")
      : undefined,
    seriesId: typeof session.seriesId === "string" ? session.seriesId : undefined,
  }));
  return { types, sessions };
}

function cloneState(state: ClassAdminState): ClassAdminState {
  return {
    types: state.types.map(cloneType),
    sessions: state.sessions.map(cloneSession),
  };
}

function readState(): ClassAdminState {
  if (typeof window === "undefined") {
    return cloneState({ types: initialTypes, sessions: initialSessions });
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return cloneState({ types: initialTypes, sessions: initialSessions });
    return (
      normalizeState(JSON.parse(raw) as unknown) ??
      cloneState({ types: initialTypes, sessions: initialSessions })
    );
  } catch {
    return cloneState({ types: initialTypes, sessions: initialSessions });
  }
}

let state: ClassAdminState = readState();
const listeners = new Set<() => void>();

function syncPublicArrays(): void {
  seedClassTypes.splice(0, seedClassTypes.length, ...state.types);
  seedClassSessions.splice(0, seedClassSessions.length, ...state.sessions);
}

syncPublicArrays();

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

function commit(next: ClassAdminState): void {
  state = next;
  syncPublicArrays();
  persist();
  emit();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getClassAdminState(): ClassAdminState {
  return state;
}

export function useClassAdminState(): ClassAdminState {
  return useSyncExternalStore(subscribe, getClassAdminState, getClassAdminState);
}

export function updateClassTypes(
  updater: ClassType[] | ((current: ClassType[]) => ClassType[])
): void {
  const types = typeof updater === "function" ? updater(state.types) : updater;
  commit({ ...state, types });
}

export function updateClassSessions(
  updater: ClassSession[] | ((current: ClassSession[]) => ClassSession[])
): void {
  const sessions = typeof updater === "function" ? updater(state.sessions) : updater;
  commit({ ...state, sessions });
}

export function resetClassAdminStore(): void {
  commit(cloneState({ types: initialTypes, sessions: initialSessions }));
}
