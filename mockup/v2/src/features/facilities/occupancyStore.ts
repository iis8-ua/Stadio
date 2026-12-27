import { useSyncExternalStore } from "react";
import type { OccupancyRecord } from "./occupancyData";
import { demoOccupancyRecords } from "./occupancyDemoData";

/**
 * Recuentos de ocupación de la sesión actual.
 * Incluye datos de demostración precargados para poder consultar el dashboard,
 * Sala y el análisis de ocupación. Los recuentos nuevos se mantienen solo
 * durante la sesión; no se persisten en localStorage ni en backend.
 * El store permite que Sala y STADIO AI compartan los mismos recuentos.
 */
let occupancyState: OccupancyRecord[] = demoOccupancyRecords.map((record) => ({
  ...record,
  zones: { ...record.zones },
}));
const listeners = new Set<() => void>();

function emit(): void {
  listeners.forEach((listener) => listener());
}

export function getOccupancyState(): OccupancyRecord[] {
  return occupancyState;
}

/** Crea o actualiza el recuento de una misma fecha y hora. */
export function upsertOccupancyRecord(record: OccupancyRecord): void {
  const exists = occupancyState.some(
    (item) => item.date === record.date && item.time === record.time
  );
  occupancyState = exists
    ? occupancyState.map((item) =>
        item.date === record.date && item.time === record.time ? record : item
      )
    : [...occupancyState, record];
  emit();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useOccupancyRecords(): OccupancyRecord[] {
  return useSyncExternalStore(subscribe, getOccupancyState, getOccupancyState);
}
