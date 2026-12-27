import { useSyncExternalStore } from "react";
import type { MaintenanceRecord } from "../../types";
import { getEquipmentState } from "./facilitiesStore";

const STORAGE_KEY = "stadio.maintenance.v1";

function seedRecords(): MaintenanceRecord[] {
  const equipment = getEquipmentState();
  return equipment
    .filter((item) => item.status === "Mantenimiento")
    .map((item) => ({
      id: `seed-${item.id}`,
      resourceId: item.id,
      resourceName: item.name,
      resourceType: "Equipamiento" as const,
      kind: "Preventivo" as const,
      description: `Revisión preventiva de ${item.name}.`,
      date: "2026-11-05",
      nextReview: item.nextMaintenance,
      responsible: "Mantenimiento",
      status: "Pendiente" as const,
    }));
}

function read(): MaintenanceRecord[] | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as MaintenanceRecord[]) : null;
  } catch {
    return null;
  }
}

let records: MaintenanceRecord[] = read() ?? seedRecords();
const listeners = new Set<() => void>();

function persist(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  } catch {
    /* almacenamiento no disponible */
  }
}

function emit(): void {
  listeners.forEach((listener) => listener());
}

if (!read()) persist();

export function useMaintenanceRecords(): MaintenanceRecord[] {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => records,
    () => records
  );
}

export function getMaintenanceRecords(): MaintenanceRecord[] {
  return records;
}

export function addMaintenanceRecord(record: MaintenanceRecord): void {
  records = [record, ...records];
  persist();
  emit();
}

export function updateMaintenanceRecord(record: MaintenanceRecord): void {
  records = records.map((item) => (item.id === record.id ? record : item));
  persist();
  emit();
}
