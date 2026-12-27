import type { FacilityReservation } from "../../types";
import {
  combineLocalDateTime,
  endOfLocalDay,
  parseLocalDateKey,
  startOfLocalDay,
} from "./availability";
import { getFacilityDefinition } from "./facilityConfig";

/** Estado temporal calculado, independiente del estado del pago. */
export type TemporalStatus = "active" | "finished";
export type StatusFilter = "all" | "active" | "finished";
export type SortField = "date" | "activity" | "duration";
export type SortDirection = "asc" | "desc";

export interface HistoryFilters {
  /** Fecha ISO local YYYY-MM-DD, incluida. */
  from?: string;
  /** Fecha ISO local YYYY-MM-DD, incluida. */
  to?: string;
  status: StatusFilter;
}

/** Campos mínimos para mezclar reservas de instalaciones y deportivas. */
export interface HistoryEntry {
  id: string;
  date: string;
  start: string;
  end: string;
  durationMinutes: number;
  activityLabel: string;
}

export function getHistoryStart(entry: HistoryEntry): Date {
  return combineLocalDateTime(entry.date, entry.start);
}

export function getHistoryEnd(entry: HistoryEntry): Date {
  return combineLocalDateTime(entry.date, entry.end);
}

export function getHistoryTemporalStatus(
  entry: HistoryEntry,
  now: Date = new Date()
): TemporalStatus {
  return getHistoryEnd(entry).getTime() > now.getTime() ? "active" : "finished";
}

export function filterHistoryEntries<T extends HistoryEntry>(
  entries: T[],
  filters: HistoryFilters,
  now: Date = new Date()
): T[] {
  const from = filters.from
    ? startOfLocalDay(parseLocalDateKey(filters.from)).getTime()
    : null;
  const to = filters.to ? endOfLocalDay(parseLocalDateKey(filters.to)).getTime() : null;

  return entries.filter((entry) => {
    const start = getHistoryStart(entry).getTime();
    if (from !== null && start < from) return false;
    if (to !== null && start > to) return false;
    if (filters.status !== "all" && getHistoryTemporalStatus(entry, now) !== filters.status) return false;
    return true;
  });
}

export function sortHistoryEntries<T extends HistoryEntry>(
  entries: T[],
  field: SortField,
  direction: SortDirection
): T[] {
  const factor = direction === "asc" ? 1 : -1;

  return [...entries].sort((a, b) => {
    let result = 0;

    if (field === "date") {
      result = getHistoryStart(a).getTime() - getHistoryStart(b).getTime();
    } else if (field === "activity") {
      result = a.activityLabel.localeCompare(b.activityLabel, "es", { sensitivity: "base" });
    } else {
      result = a.durationMinutes - b.durationMinutes;
    }

    if (result !== 0) return result * factor;
    return getHistoryStart(a).getTime() - getHistoryStart(b).getTime();
  });
}

export function getReservationStart(reservation: FacilityReservation): Date {
  return combineLocalDateTime(reservation.date, reservation.start);
}

export function getReservationEnd(reservation: FacilityReservation): Date {
  return combineLocalDateTime(reservation.date, reservation.end);
}

export function getTemporalStatus(
  reservation: FacilityReservation,
  now: Date = new Date()
): TemporalStatus {
  return getReservationEnd(reservation).getTime() > now.getTime() ? "active" : "finished";
}

/** Etiqueta usada para mostrar y ordenar alfabéticamente la actividad. */
export function getActivityLabel(reservation: FacilityReservation): string {
  const facility = getFacilityDefinition(reservation.facilityType).name;
  const resource = reservation.resourceName;

  // Evita duplicar el nombre cuando el recurso ya identifica la instalación
  // (Tenis, Parque infantil) o lo incluye (Pádel 1).
  if (resource.toLowerCase() === facility.toLowerCase()) return facility;
  if (resource.toLowerCase().startsWith(facility.toLowerCase())) return resource;
  return `${facility} · ${resource}`;
}

/** Filtro combinado por rango inclusivo y estado temporal. */
export function filterFacilityReservations(
  reservations: FacilityReservation[],
  filters: HistoryFilters,
  now: Date = new Date()
): FacilityReservation[] {
  const from = filters.from
    ? startOfLocalDay(parseLocalDateKey(filters.from)).getTime()
    : null;
  const to = filters.to ? endOfLocalDay(parseLocalDateKey(filters.to)).getTime() : null;

  return reservations.filter((reservation) => {
    const start = getReservationStart(reservation).getTime();
    if (from !== null && start < from) return false;
    if (to !== null && start > to) return false;
    if (filters.status !== "all" && getTemporalStatus(reservation, now) !== filters.status) return false;
    return true;
  });
}

/** Ordenación estable por fecha, actividad o duración, en ambos sentidos. */
export function sortFacilityReservations(
  reservations: FacilityReservation[],
  field: SortField,
  direction: SortDirection
): FacilityReservation[] {
  const factor = direction === "asc" ? 1 : -1;

  return [...reservations].sort((a, b) => {
    let result = 0;

    if (field === "date") {
      result = getReservationStart(a).getTime() - getReservationStart(b).getTime();
    } else if (field === "activity") {
      result = getActivityLabel(a).localeCompare(getActivityLabel(b), "es", {
        sensitivity: "base",
      });
    } else {
      result = a.durationMinutes - b.durationMinutes;
    }

    // La dirección solo afecta al criterio elegido; el desempate por fecha
    // se mantiene ascendente para que el resultado sea estable y predecible.
    if (result !== 0) return result * factor;
    return getReservationStart(a).getTime() - getReservationStart(b).getTime();
  });
}
