import { useSyncExternalStore } from "react";

export type FacilityActivityType =
  | "incident_created"
  | "incident_status"
  | "equipment_status"
  | "occupancy"
  | "distribution";

export interface FacilityActivityEvent {
  id: string;
  type: FacilityActivityType;
  title: string;
  description: string;
  timestamp: string;
  responsible: string;
  entityId?: string;
  to: string;
}

/**
 * Actividad de sala de la sesión actual. No se persiste en backend.
 * Se usa para que el dashboard muestre los cambios reales realizados desde Sala.
 */
let activityState: FacilityActivityEvent[] = [];
const listeners = new Set<() => void>();

function emit(): void {
  listeners.forEach((listener) => listener());
}

export function getActivityState(): FacilityActivityEvent[] {
  return activityState;
}

export function addFacilityActivity(
  event: Omit<FacilityActivityEvent, "id" | "timestamp"> & {
    timestamp?: string;
  }
): void {
  const next: FacilityActivityEvent = {
    ...event,
    id: `activity-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: event.timestamp ?? new Date().toISOString(),
  };
  activityState = [next, ...activityState].slice(0, 50);
  emit();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useFacilityActivity(): FacilityActivityEvent[] {
  return useSyncExternalStore(subscribe, getActivityState, getActivityState);
}
