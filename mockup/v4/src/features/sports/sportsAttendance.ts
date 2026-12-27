import { useSyncExternalStore } from "react";
import type { SportSession, SportsReservation } from "../../types";
import { combineLocalDateTime } from "../../utils/date";
import { getSportsReservations } from "./sportsReservations";
import { applyAttendanceBehaviorChange } from "./clientBehavior";

/**
 * Persistencia de asistencia del mockup.
 *
 * El backend Laravel de este repositorio no expone todavía un módulo de
 * deportes; esta capa guarda los registros en localStorage para que el flujo
 * sea funcional y persistente entre recargas. Las validaciones están
 * centralizadas aquí para que el adaptador pueda sustituirse por el endpoint
 * Laravel sin cambiar la interfaz del detalle de clase.
 */

export type SportsAttendanceStatus = "pending" | "attended" | "absent";

export interface SportsAttendanceRecord {
  sessionId: string;
  reservationId: string;
  ownerId: string;
  status: Exclude<SportsAttendanceStatus, "pending">;
  updatedAt: string;
}

export interface SportsAttendanceSummary {
  total: number;
  attended: number;
  absent: number;
  pending: number;
}

const STORAGE_KEY = "stadio.sportsAttendance.v1";
const DEMO_SEED_KEY = "stadio.sportsAttendance.demoSeeded.v1";

function isAttendanceStatus(value: unknown): value is SportsAttendanceStatus {
  return value === "pending" || value === "attended" || value === "absent";
}

function normalizeRecord(value: unknown): SportsAttendanceRecord | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Partial<SportsAttendanceRecord>;
  const valid =
    typeof record.sessionId === "string" &&
    typeof record.reservationId === "string" &&
    typeof record.ownerId === "string" &&
    (record.status === "attended" || record.status === "absent") &&
    typeof record.updatedAt === "string";
  return valid ? (record as SportsAttendanceRecord) : null;
}

function readRecords(): SportsAttendanceRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    return parsed
      .map(normalizeRecord)
      .filter((record): record is SportsAttendanceRecord => {
        if (!record) return false;
        const key = `${record.sessionId}|${record.reservationId}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
  } catch {
    return [];
  }
}

/**
 * Rellena una única vez las clases ya finalizadas del mecanismo de demo.
 * No toca registros existentes ni clases futuras o en curso.
 */
function seedDemoAttendance(): SportsAttendanceRecord[] {
  const now = new Date();
  const seen = new Set<string>();
  const output: SportsAttendanceRecord[] = [];

  for (const reservation of getSportsReservations()) {
    if (
      reservation.serviceType !== "group_class" ||
      !reservation.sessionId ||
      !reservation.date ||
      !reservation.end
    ) {
      continue;
    }

    const end = combineLocalDateTime(reservation.date, reservation.end);
    if (end.getTime() > now.getTime()) continue;

    const key = `${reservation.sessionId}|${reservation.id}`;
    if (seen.has(key)) continue;
    seen.add(key);
    output.push({
      sessionId: reservation.sessionId,
      reservationId: reservation.id,
      ownerId: reservation.ownerId,
      status: "attended",
      updatedAt: end.toISOString(),
    });
  }

  return output;
}

const storedRecords = readRecords();
let records: SportsAttendanceRecord[] = storedRecords;

if (typeof window !== "undefined") {
  try {
    const alreadySeeded =
      window.localStorage.getItem(DEMO_SEED_KEY) === "1";
    if (!alreadySeeded) {
      const existingKeys = new Set(
        storedRecords.map((record) => `${record.sessionId}|${record.reservationId}`)
      );
      const seeded = seedDemoAttendance().filter(
        (record) => !existingKeys.has(`${record.sessionId}|${record.reservationId}`)
      );
      records = [...storedRecords, ...seeded];
      persist(records);
      window.localStorage.setItem(DEMO_SEED_KEY, "1");
    }
  } catch {
    /* almacenamiento no disponible */
  }
}

const listeners = new Set<() => void>();

function emit(): void {
  for (const listener of listeners) listener();
}

function persist(next: SportsAttendanceRecord[]): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    return true;
  } catch {
    return false;
  }
}

export function subscribeSportsAttendance(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getSportsAttendanceRecords(): SportsAttendanceRecord[] {
  return records;
}

export function useSportsAttendanceRecords(): SportsAttendanceRecord[] {
  return useSyncExternalStore(
    subscribeSportsAttendance,
    getSportsAttendanceRecords,
    getSportsAttendanceRecords
  );
}

export function isAttendanceOpen(
  session: SportSession,
  now: Date = new Date()
): boolean {
  const start = combineLocalDateTime(session.date, session.start);
  return now.getTime() >= start.getTime();
}

export function getAttendanceStatus(
  sessionId: string,
  reservationId: string,
  currentRecords: SportsAttendanceRecord[] = records
): SportsAttendanceStatus {
  return (
    currentRecords.find(
      (record) =>
        record.sessionId === sessionId && record.reservationId === reservationId
    )?.status ?? "pending"
  );
}

export function getAttendanceSummary(
  sessionId: string,
  participants: SportsReservation[],
  currentRecords: SportsAttendanceRecord[] = records
): SportsAttendanceSummary {
  const summary: SportsAttendanceSummary = {
    total: participants.length,
    attended: 0,
    absent: 0,
    pending: 0,
  };
  for (const participant of participants) {
    const status = getAttendanceStatus(sessionId, participant.id, currentRecords);
    if (status === "attended") summary.attended += 1;
    else if (status === "absent") summary.absent += 1;
    else summary.pending += 1;
  }
  return summary;
}

export type AttendanceValidationResult =
  | { ok: true }
  | { ok: false; message: string };

export function validateAttendanceSession(
  session: SportSession,
  monitorId: string,
  now: Date = new Date()
): AttendanceValidationResult {
  if (!session.monitorId || session.monitorId !== monitorId) {
    return { ok: false, message: "No puedes gestionar la asistencia de una clase que no tienes asignada." };
  }
  if (!isAttendanceOpen(session, now)) {
    return { ok: false, message: "La clase todavía no ha comenzado. Podrás pasar lista cuando empiece." };
  }
  return { ok: true };
}

export function validateAttendanceChange(
  session: SportSession,
  reservation: SportsReservation,
  participants: SportsReservation[],
  monitorId: string,
  status: SportsAttendanceStatus,
  now: Date = new Date()
): AttendanceValidationResult {
  const sessionValidation = validateAttendanceSession(session, monitorId, now);
  if (!sessionValidation.ok) return sessionValidation;

  if (!isAttendanceStatus(status)) {
    return { ok: false, message: "El estado de asistencia no es válido." };
  }
  if (
    reservation.serviceType !== "group_class" ||
    reservation.sessionId !== session.id
  ) {
    return { ok: false, message: "La reserva no pertenece a esta clase." };
  }
  if (!participants.some((participant) => participant.id === reservation.id)) {
    return { ok: false, message: "La reserva no está activa en esta clase." };
  }
  return { ok: true };
}

/** Aplica un cambio a la lista, eliminando el registro si vuelve a pendiente. */
export function applyAttendanceRecord(
  currentRecords: SportsAttendanceRecord[],
  sessionId: string,
  reservation: SportsReservation,
  status: SportsAttendanceStatus,
  now: Date = new Date()
): SportsAttendanceRecord[] {
  const withoutCurrent = currentRecords.filter(
    (record) =>
      !(
        record.sessionId === sessionId &&
        record.reservationId === reservation.id
      )
  );
  if (status === "pending") return withoutCurrent;
  return [
    ...withoutCurrent,
    {
      sessionId,
      reservationId: reservation.id,
      ownerId: reservation.ownerId,
      status,
      updatedAt: now.toISOString(),
    },
  ];
}

export type AttendanceMutationResult =
  | { ok: true; status?: SportsAttendanceStatus; count?: number }
  | { ok: false; message: string };

export function setSportsAttendance(input: {
  session: SportSession;
  reservation: SportsReservation;
  participants: SportsReservation[];
  monitorId: string;
  status: SportsAttendanceStatus;
  now?: Date;
}): AttendanceMutationResult {
  const validation = validateAttendanceChange(
    input.session,
    input.reservation,
    input.participants,
    input.monitorId,
    input.status,
    input.now
  );
  if (!validation.ok) return validation;

  const previousStatus = getAttendanceStatus(
    input.session.id,
    input.reservation.id,
    records
  );
  const next = applyAttendanceRecord(
    records,
    input.session.id,
    input.reservation,
    input.status,
    input.now
  );
  if (!persist(next)) {
    return { ok: false, message: "No se pudo guardar la asistencia. Inténtalo de nuevo." };
  }
  records = next;
  emit();
  if (input.session.sport === "padel" || input.session.sport === "tennis") {
    applyAttendanceBehaviorChange({
      clientId: input.reservation.ownerId,
      previousStatus,
      nextStatus: input.status,
      sessionId: input.session.id,
      sessionLabel: `${input.session.sport === "padel" ? "Pádel" : "Tenis"} · ${input.session.category} · ${input.session.level} · ${input.session.date} ${input.session.start}`,
    });
  }
  return { ok: true, status: input.status };
}

export function markAllSportsAttendanceAttended(input: {
  session: SportSession;
  participants: SportsReservation[];
  monitorId: string;
  now?: Date;
}): AttendanceMutationResult {
  const sessionValidation = validateAttendanceSession(
    input.session,
    input.monitorId,
    input.now
  );
  if (!sessionValidation.ok) return sessionValidation;
  const uniqueParticipants = [
    ...new Map(input.participants.map((reservation) => [reservation.id, reservation])).values(),
  ];
  if (uniqueParticipants.length === 0) {
    return { ok: false, message: "No hay participantes para pasar lista." };
  }
  if (
    uniqueParticipants.some(
      (reservation) =>
        reservation.serviceType !== "group_class" ||
        reservation.sessionId !== input.session.id
    )
  ) {
    return { ok: false, message: "Hay reservas que no pertenecen a esta clase." };
  }

  const now = input.now ?? new Date();
  const previousStatuses = uniqueParticipants.map((reservation) => ({
    reservation,
    status: getAttendanceStatus(input.session.id, reservation.id, records),
  }));
  const withoutSession = records.filter(
    (record) => record.sessionId !== input.session.id
  );
  const additions = uniqueParticipants.map((reservation) => ({
    sessionId: input.session.id,
    reservationId: reservation.id,
    ownerId: reservation.ownerId,
    status: "attended" as const,
    updatedAt: now.toISOString(),
  }));
  const next = [...withoutSession, ...additions];

  if (!persist(next)) {
    return { ok: false, message: "No se pudo guardar la asistencia. Inténtalo de nuevo." };
  }
  records = next;
  emit();
  if (input.session.sport === "padel" || input.session.sport === "tennis") {
    for (const previous of previousStatuses) {
      if (previous.status === "attended") continue;
      applyAttendanceBehaviorChange({
        clientId: previous.reservation.ownerId,
        previousStatus: previous.status,
        nextStatus: "attended",
        sessionId: input.session.id,
        sessionLabel: `${input.session.sport === "padel" ? "Pádel" : "Tenis"} · ${input.session.category} · ${input.session.level} · ${input.session.date} ${input.session.start}`,
      });
    }
  }
  return { ok: true, count: additions.length };
}
