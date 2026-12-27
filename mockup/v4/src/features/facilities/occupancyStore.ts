import { useSyncExternalStore } from "react";
import type { OccupancyRecord } from "./occupancyData";
import { demoOccupancyRecords } from "./occupancyDemoData";

/**
 * Recuentos de ocupación compartidos entre Sala, administración y STADIO AI.
 * Se persisten en localStorage para que los recuentos registrados por el
 * instructor sigan disponibles para el administrador y tras recargar.
 */
const STORAGE_KEY = "stadio.occupancy.v1";

function cloneSeed(): OccupancyRecord[] {
  return demoOccupancyRecords.map((record) => ({
    ...record,
    zones: { ...record.zones },
  }));
}

function normalizeRecord(value: unknown): OccupancyRecord | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Partial<OccupancyRecord>;
  if (
    typeof raw.id !== "string" ||
    typeof raw.date !== "string" ||
    typeof raw.time !== "string" ||
    typeof raw.instructorId !== "string" ||
    typeof raw.instructorName !== "string" ||
    !raw.zones ||
    typeof raw.zones !== "object"
  ) {
    return null;
  }
  const zones: Record<string, number> = {};
  for (const [zoneId, people] of Object.entries(raw.zones as Record<string, unknown>)) {
    if (typeof people === "number" && Number.isFinite(people) && people >= 0) {
      zones[zoneId] = people;
    }
  }
  return {
    id: raw.id,
    date: raw.date,
    time: raw.time,
    instructorId: raw.instructorId,
    instructorName: raw.instructorName,
    zones,
  };
}

function read(): OccupancyRecord[] {
  if (typeof window === "undefined") return cloneSeed();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return cloneSeed();
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return cloneSeed();
    const normalized = parsed
      .map(normalizeRecord)
      .filter((record): record is OccupancyRecord => record !== null);
    return normalized;
  } catch {
    return cloneSeed();
  }
}

let occupancyState: OccupancyRecord[] = read();
const listeners = new Set<() => void>();

function persist(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(occupancyState));
  } catch {
    /* almacenamiento no disponible */
  }
}

function emit(): void {
  listeners.forEach((listener) => listener());
}

export function getOccupancyState(): OccupancyRecord[] {
  return occupancyState;
}

/** Crea o actualiza el recuento de una misma fecha y hora. */
export function upsertOccupancyRecord(record: OccupancyRecord): void {
  const next: OccupancyRecord = { ...record, zones: { ...record.zones } };
  const exists = occupancyState.some(
    (item) => item.date === next.date && item.time === next.time
  );
  occupancyState = exists
    ? occupancyState.map((item) =>
        item.date === next.date && item.time === next.time ? next : item
      )
    : [...occupancyState, next];
  persist();
  emit();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useOccupancyRecords(): OccupancyRecord[] {
  return useSyncExternalStore(subscribe, getOccupancyState, getOccupancyState);
}
