import { useSyncExternalStore } from "react";
import type { Equipment, Incident } from "../../types";
import { equipment as equipmentSeed, incidents as incidentsSeed } from "../../data/employees";

/**
 * Estado de sala compartido durante la sesión actual.
 * Los cambios son locales y no se persisten al recargar: la persistencia real
 * requiere backend. Se usa para que Sala y STADIO AI trabajen con los mismos
 * datos mientras se navega por el portal.
 */
let equipmentState: Equipment[] = equipmentSeed;
let incidentState: Incident[] = incidentsSeed;

const equipmentListeners = new Set<() => void>();
const incidentListeners = new Set<() => void>();

function emitEquipment(): void {
  equipmentListeners.forEach((listener) => listener());
}

function emitIncidents(): void {
  incidentListeners.forEach((listener) => listener());
}

export function getEquipmentState(): Equipment[] {
  return equipmentState;
}

export function getIncidentState(): Incident[] {
  return incidentState;
}

export function updateEquipment(
  updater: (current: Equipment[]) => Equipment[]
): void {
  equipmentState = updater(equipmentState);
  emitEquipment();
}

export function updateIncidents(
  updater: (current: Incident[]) => Incident[]
): void {
  incidentState = updater(incidentState);
  emitIncidents();
}

function subscribeEquipment(listener: () => void): () => void {
  equipmentListeners.add(listener);
  return () => equipmentListeners.delete(listener);
}

function subscribeIncidents(listener: () => void): () => void {
  incidentListeners.add(listener);
  return () => incidentListeners.delete(listener);
}

export function useEquipmentState(): Equipment[] {
  return useSyncExternalStore(subscribeEquipment, getEquipmentState, getEquipmentState);
}

export function useIncidentState(): Incident[] {
  return useSyncExternalStore(subscribeIncidents, getIncidentState, getIncidentState);
}
