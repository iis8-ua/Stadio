import { useSyncExternalStore } from "react";

/**
 * Registro de auditoría de acciones administrativas.
 *
 * Es de solo lectura desde la interfaz: únicamente se añaden entradas nuevas.
 * No existe ninguna operación pública para editar o eliminar el historial.
 */

export type AuditAction =
  | "Datos del gimnasio"
  | "Horarios y calendario"
  | "Notificaciones"
  | "Integraciones"
  | "Seguridad"
  | "Roles y permisos"
  | "Preferencias"
  | "Perfil"
  | "Clientes"
  | "Empleados"
  | "Clases"
  | "Deportes"
  | "Reservas"
  | "Instalaciones"
  | "Incidencias"
  | "Promociones";

export interface AuditEntry {
  id: string;
  user: string;
  action: AuditAction;
  detail: string;
  entity: string;
  at: string;
}

export interface AuditFilters {
  user?: string;
  action?: string;
  from?: string;
  to?: string;
}

const STORAGE_KEY = "stadio.auditLog.v1";
const MAX_ENTRIES = 300;

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object";
}

function read(): AuditEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isRecord).flatMap((entry) => {
      if (
        typeof entry.id !== "string" ||
        typeof entry.user !== "string" ||
        typeof entry.action !== "string" ||
        typeof entry.detail !== "string" ||
        typeof entry.entity !== "string" ||
        typeof entry.at !== "string"
      ) {
        return [];
      }
      return [entry as unknown as AuditEntry];
    });
  } catch {
    return [];
  }
}

let entries: AuditEntry[] = read();
const listeners = new Set<() => void>();

function emit(): void {
  for (const listener of listeners) listener();
}

function persist(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  } catch {
    /* almacenamiento no disponible */
  }
}

export function getAuditLog(): AuditEntry[] {
  return entries;
}

export function useAuditLog(): AuditEntry[] {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getAuditLog,
    getAuditLog
  );
}

let sequence = 0;

/** Añade una entrada. No existe una función equivalente para modificar entradas. */
export function appendAudit(
  action: AuditAction,
  detail: string,
  entity: string,
  user = "Laura"
): void {
  sequence += 1;
  const entry: AuditEntry = {
    id: `audit-${Date.now()}-${sequence}`,
    user,
    action,
    detail,
    entity,
    at: new Date().toISOString(),
  };
  entries = [entry, ...entries].slice(0, MAX_ENTRIES);
  persist();
  emit();
}

export function filterAuditLog(entriesToFilter: AuditEntry[], filters: AuditFilters): AuditEntry[] {
  return entriesToFilter.filter((entry) => {
    if (filters.user && filters.user !== "all" && entry.user !== filters.user) return false;
    if (filters.action && filters.action !== "all" && entry.action !== filters.action) return false;
    if (filters.from && entry.at.slice(0, 10) < filters.from) return false;
    if (filters.to && entry.at.slice(0, 10) > filters.to) return false;
    return true;
  });
}

export function auditUsers(entriesToRead: AuditEntry[]): string[] {
  return [...new Set(entriesToRead.map((entry) => entry.user))].sort();
}
