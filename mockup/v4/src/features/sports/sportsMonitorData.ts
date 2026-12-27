import type { SportSession, SportsReservation } from "../../types";
import { combineLocalDateTime } from "../../utils/date";

export type SessionTimeStatus = "upcoming" | "in_progress" | "finished";
export type SessionStateFilter = "all" | "available" | "full" | "attention";

export interface SessionOccupancy {
  reservations: SportsReservation[];
  booked: number;
  capacity: number | null | undefined;
  remaining: number | null;
  isFull: boolean;
  hasAvailablePlaces: boolean;
  unlimited: boolean;
  capacityPending: boolean;
  timeStatus: SessionTimeStatus;
  needsAttention: boolean;
  attentionReasons: string[];
}

export interface SportsWeekSummary {
  classCount: number;
  confirmedReservations: number;
  attentionCount: number;
}

/**
 * Reservas válidas de una sesión. La vista del monitor no debe duplicar
 * participantes ni mezclar entrenamientos personales.
 *
 * El modelo actual no tiene un estado de cancelación para las reservas de
 * grupo: las reservas de grupo que existen se consideran confirmadas.
 */
export function getSessionReservations(
  sessionId: string,
  reservations: SportsReservation[]
): SportsReservation[] {
  const seen = new Set<string>();
  const output: SportsReservation[] = [];

  for (const reservation of reservations) {
    if (
      reservation.serviceType !== "group_class" ||
      reservation.sessionId !== sessionId
    ) {
      continue;
    }

    // Una misma persona no puede ocupar dos plazas en la misma sesión.
    const key = `${reservation.sessionId}|${reservation.ownerId}`;
    if (seen.has(key)) continue;
    seen.add(key);
    output.push(reservation);
  }

  return output;
}

function getTimeStatus(session: SportSession, now: Date): SessionTimeStatus {
  const start = combineLocalDateTime(session.date, session.start);
  const end = combineLocalDateTime(session.date, session.end);

  if (now.getTime() < start.getTime()) return "upcoming";
  if (now.getTime() < end.getTime()) return "in_progress";
  return "finished";
}

export function getSessionOccupancy(
  session: SportSession,
  reservations: SportsReservation[],
  now: Date = new Date()
): SessionOccupancy {
  const sessionReservations = getSessionReservations(session.id, reservations);
  const booked = sessionReservations.length;
  const capacity = session.capacity;
  const unlimited = capacity === null;
  const capacityPending = capacity === undefined;
  const remaining = typeof capacity === "number" ? Math.max(0, capacity - booked) : null;
  const isFull = remaining !== null && remaining === 0;
  const hasAvailablePlaces = unlimited || (remaining !== null && remaining > 0);

  const attentionReasons: string[] = [];
  if (!session.monitorId) attentionReasons.push("Monitor por asignar");
  if (!session.court || session.court === "Por asignar") {
    attentionReasons.push("Pista por asignar");
  }
  if (capacityPending) attentionReasons.push("Aforo por configurar");

  return {
    reservations: sessionReservations,
    booked,
    capacity,
    remaining,
    isFull,
    hasAvailablePlaces,
    unlimited,
    capacityPending,
    timeStatus: getTimeStatus(session, now),
    needsAttention: attentionReasons.length > 0,
    attentionReasons,
  };
}

export function matchesSessionState(
  session: SportSession,
  reservations: SportsReservation[],
  filter: SessionStateFilter,
  now: Date = new Date()
): boolean {
  if (filter === "all") return true;
  const occupancy = getSessionOccupancy(session, reservations, now);

  if (filter === "attention") return occupancy.needsAttention;
  if (filter === "full") return occupancy.isFull;
  return occupancy.hasAvailablePlaces;
}

export function getSportsWeekSummary(
  sessions: SportSession[],
  reservations: SportsReservation[],
  now: Date = new Date()
): SportsWeekSummary {
  const sessionIds = new Set(sessions.map((session) => session.id));
  const seen = new Set<string>();
  let confirmedReservations = 0;

  for (const reservation of reservations) {
    if (
      reservation.serviceType !== "group_class" ||
      !reservation.sessionId ||
      !sessionIds.has(reservation.sessionId)
    ) {
      continue;
    }

    const key = `${reservation.sessionId}|${reservation.ownerId}`;
    if (seen.has(key)) continue;
    seen.add(key);
    confirmedReservations += 1;
  }

  return {
    classCount: sessions.length,
    confirmedReservations,
    attentionCount: sessions.filter(
      (session) => getSessionOccupancy(session, reservations, now).needsAttention
    ).length,
  };
}

/** Día que debe abrirse al entrar o al cambiar de semana. */
export function getDefaultSelectedDate(
  weekKeys: string[],
  sessions: SportSession[],
  todayKey: string
): string {
  const datesWithClasses = new Set(sessions.map((session) => session.date));

  if (weekKeys.includes(todayKey)) {
    if (datesWithClasses.has(todayKey)) return todayKey;
    const nextWithClasses = weekKeys.find(
      (dateKey) => dateKey > todayKey && datesWithClasses.has(dateKey)
    );
    if (nextWithClasses) return nextWithClasses;
    return todayKey;
  }

  return weekKeys.find((dateKey) => datesWithClasses.has(dateKey)) ?? weekKeys[0] ?? todayKey;
}
