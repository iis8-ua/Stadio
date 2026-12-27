import { useSyncExternalStore } from "react";
import type {
  SportSession,
  SportsBonus,
  SportsModality,
  SportsPaymentStatus,
  SportsReservation,
  SportsTrainer,
  SportType,
} from "../../types";
import { currentClient } from "../../data/users";
import { addLocalDays, combineLocalDateTime, formatDateShort, startOfLocalDay, toLocalDateKey } from "../../utils/date";
import {
  addClientNotification,
  type ClientNotification,
} from "../notifications/clientNotifications";
import {
  SPORT_INFO,
  SPORTS_CLASS_TEMPLATES,
  SPORTS_TRAINERS,
  getModalitySessions,
  type ParticipantCount,
} from "./sportsConfig";
import {
  generateSessionsForWeek,
  getWeekStart,
  validateGroupClassReservation,
  validatePersonalTrainingBooking,
  type PersonalTrainingDraft,
} from "./sportsSchedule";
import { validateControlledBooking } from "./sportsLevels";
import { getSportsProfile } from "./sportsProfile";
import {
  getClientSexForRules,
  validateCategoryCompatibility,
} from "./sportsCategories";

const RESERVATIONS_KEY = "stadio.sportsReservations.v1";
const BONUSES_KEY = "stadio.sportsBonuses.v1";
const DEMO_ATTENDEE_OWNERS = ["c2", "c3", "c4", "c5", "c6"];

function isPaymentStatus(value: unknown): value is SportsPaymentStatus {
  return value === "pending_payment" || value === "paid" || value === "pending_confirmation";
}

function normalizeReservation(value: unknown): SportsReservation | null {
  if (!value || typeof value !== "object") return null;
  const reservation = value as Partial<SportsReservation>;
  const valid =
    typeof reservation.id === "string" &&
    typeof reservation.ownerId === "string" &&
    (reservation.serviceType === "group_class" || reservation.serviceType === "personal_training") &&
    (reservation.sport === "padel" || reservation.sport === "tennis") &&
    typeof reservation.title === "string" &&
    typeof reservation.date === "string" &&
    typeof reservation.start === "string" &&
    typeof reservation.end === "string" &&
    typeof reservation.durationMinutes === "number" &&
    isPaymentStatus(reservation.paymentStatus);

  return valid ? (reservation as SportsReservation) : null;
}

function normalizeBonus(value: unknown): SportsBonus | null {
  if (!value || typeof value !== "object") return null;
  const bonus = value as Partial<SportsBonus>;
  const valid =
    typeof bonus.id === "string" &&
    typeof bonus.ownerId === "string" &&
    (bonus.sport === "padel" || bonus.sport === "tennis") &&
    typeof bonus.participants === "number" &&
    typeof bonus.trainerId === "string" &&
    typeof bonus.trainerName === "string" &&
    typeof bonus.totalSessions === "number" &&
    typeof bonus.usedSessions === "number" &&
    typeof bonus.price === "number" &&
    typeof bonus.purchasedAt === "string";

  return valid ? (bonus as SportsBonus) : null;
}

function readStored<T>(key: string, normalize: (value: unknown) => T | null): T[] | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    return parsed.map(normalize).filter((item): item is T => item !== null);
  } catch {
    return null;
  }
}

function seedReservations(): SportsReservation[] {
  const today = startOfLocalDay(new Date());
  const day = (offset: number) => toLocalDateKey(addLocalDays(today, offset));

  return [
    {
      id: "sports-demo-1",
      ownerId: currentClient.id,
      serviceType: "group_class",
      sport: "padel",
      title: "Pádel · Femenino · Iniciación",
      date: day(-4),
      start: "18:00",
      end: "18:50",
      durationMinutes: 50,
      category: "Femenino",
      level: "Iniciación",
      court: "Pista 3",
      sessionId: "seed-group-padel",
      paymentStatus: "paid",
      createdAt: new Date().toISOString(),
    },
    {
      id: "sports-demo-2",
      ownerId: currentClient.id,
      serviceType: "personal_training",
      sport: "tennis",
      title: "Tenis · Entrenamiento personal",
      date: day(-2),
      start: "19:00",
      end: "20:00",
      durationMinutes: 60,
      trainerId: "sports-marta",
      trainerName: "Marta López",
      participants: 1,
      price: 35,
      paymentStatus: "paid",
      createdAt: new Date().toISOString(),
    },
    {
      id: "sports-demo-3",
      ownerId: currentClient.id,
      serviceType: "group_class",
      sport: "tennis",
      title: "Tenis · Adultos",
      date: day(0),
      start: "19:00",
      end: "20:00",
      durationMinutes: 60,
      category: "Adultos",
      level: "Iniciación",
      court: "Pista por asignar",
      sessionId: "seed-group-tennis",
      paymentStatus: "paid",
      createdAt: new Date().toISOString(),
    },
  ];
}

/**
 * Rellena las clases deportivas con clientes de demostración para que las
 * pantallas del monitor, el cliente y el análisis de deportes no aparezcan
 * vacías. Se cubren la semana actual y las dos anteriores/posteriores.
 * No duplica reservas existentes de la misma sesión y cliente.
 */
function withDemoAttendees(base: SportsReservation[]): SportsReservation[] {
  const existing = new Set(
    base
      .filter(
        (reservation) =>
          reservation.serviceType === "group_class" && reservation.sessionId
      )
      .map((reservation) => `${reservation.sessionId}|${reservation.ownerId}`)
  );
  const additions: SportsReservation[] = [];
  const currentWeek = getWeekStart(new Date());

  for (let offset = -2; offset <= 2; offset += 1) {
    const weekStart = addLocalDays(currentWeek, offset * 7);
    const sessions = generateSessionsForWeek(
      SPORTS_CLASS_TEMPLATES.filter((template) => template.monitorId),
      weekStart
    );

    sessions.forEach((session, sessionIndex) => {
      const attendeeCount = 3 + ((sessionIndex + offset + 10) % 2);
      DEMO_ATTENDEE_OWNERS.slice(0, attendeeCount).forEach(
        (ownerId) => {
          const key = `${session.id}|${ownerId}`;
          if (existing.has(key)) return;
          existing.add(key);
          additions.push({
            id: `sports-demo-att-${session.id}-${ownerId}`,
            ownerId,
            serviceType: "group_class",
            sport: session.sport,
            title: `${SPORT_INFO[session.sport].name} · ${session.category} · ${session.level}`,
            date: session.date,
            start: session.start,
            end: session.end,
            durationMinutes: session.durationMinutes,
            category: session.category,
            level: session.level,
            court: session.court,
            sessionId: session.id,
            paymentStatus: "paid",
            createdAt: new Date().toISOString(),
          });
        }
      );
    });
  }

  return [...base, ...additions];
}

const storedReservations = readStored(RESERVATIONS_KEY, normalizeReservation);
const storedBonuses = readStored(BONUSES_KEY, normalizeBonus);

let reservations: SportsReservation[] = withDemoAttendees(
  storedReservations ?? seedReservations()
);
let bonuses: SportsBonus[] = storedBonuses ?? [];
const listeners = new Set<() => void>();

function persist(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(RESERVATIONS_KEY, JSON.stringify(reservations));
    window.localStorage.setItem(BONUSES_KEY, JSON.stringify(bonuses));
  } catch {
    /* almacenamiento no disponible */
  }
}

if (storedReservations === null || storedBonuses === null) persist();

function emit(): void {
  for (const listener of listeners) listener();
}

export function subscribeSportsReservations(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getSportsReservations(): SportsReservation[] {
  return reservations;
}

export function getSportsBonuses(): SportsBonus[] {
  return bonuses;
}

export function useSportsReservations(): SportsReservation[] {
  return useSyncExternalStore(
    subscribeSportsReservations,
    getSportsReservations,
    getSportsReservations
  );
}

export function useSportsBonuses(): SportsBonus[] {
  return useSyncExternalStore(
    subscribeSportsReservations,
    getSportsBonuses,
    getSportsBonuses
  );
}

export function getSportsReservationsForOwner(ownerId: string): SportsReservation[] {
  return reservations.filter((reservation) => reservation.ownerId === ownerId);
}

export type CreateGroupClassResult =
  | { ok: true; reservation: SportsReservation }
  | { ok: false; message: string };

export function createGroupClassReservation(
  session: SportSession,
  ownerId: string,
  now: Date = new Date()
): CreateGroupClassResult {
  const clientSex = getClientSexForRules(ownerId);
  if (clientSex) {
    const categoryCheck = validateCategoryCompatibility(session.category, clientSex);
    if (!categoryCheck.ok) return { ok: false, message: categoryCheck.message };
  }

  const validation = validateGroupClassReservation(session, reservations, ownerId, now);
  if (!validation.ok) return { ok: false, message: validation.message };

  const reservation: SportsReservation = {
    id: `sports-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    ownerId,
    serviceType: "group_class",
    sport: session.sport,
    title: `${SPORT_INFO[session.sport].name} · ${session.category} · ${session.level}`,
    date: session.date,
    start: session.start,
    end: session.end,
    durationMinutes: session.durationMinutes,
    category: session.category,
    level: session.level,
    court: session.court,
    sessionId: session.id,
    price: session.price,
    paymentStatus: "paid",
    createdAt: new Date().toISOString(),
  };

  reservations = [...reservations, reservation];
  persist();
  emit();

  return { ok: true, reservation };
}

export interface PersonalTrainingBookingInput extends PersonalTrainingDraft {
  english?: boolean;
}

export type CreatePersonalTrainingResult =
  | { ok: true; reservation: SportsReservation; bonus?: SportsBonus }
  | { ok: false; message: string };

export function createPersonalTrainingReservation(
  input: PersonalTrainingBookingInput,
  ownerId: string,
  trainers: SportsTrainer[] = SPORTS_TRAINERS,
  now: Date = new Date()
): CreatePersonalTrainingResult {
  const validation = validatePersonalTrainingBooking(input, trainers, reservations, now);
  if (!validation.ok) return { ok: false, message: validation.message };

  let bonus: SportsBonus | undefined;
  if (input.modality !== "single") {
    bonus = {
      id: `bonus-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      ownerId,
      sport: input.sport,
      participants: input.participants,
      trainerId: validation.trainer.id,
      trainerName: validation.trainer.name,
      totalSessions: validation.sessions,
      usedSessions: 1,
      price: validation.price,
      purchasedAt: new Date().toISOString(),
    };
    bonuses = [...bonuses, bonus];
  }

  const reservation: SportsReservation = {
    id: `sports-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    ownerId,
    serviceType: "personal_training",
    sport: input.sport,
    title: `${SPORT_INFO[input.sport].name} · Entrenamiento personal`,
    date: input.date,
    start: validation.slot.start,
    end: validation.slot.end,
    durationMinutes: validation.slot.durationMinutes,
    trainerId: validation.trainer.id,
    trainerName: validation.trainer.name,
    participants: input.participants,
    sessionCount: validation.sessions,
    bonusId: bonus?.id,
    price: validation.price,
    paymentStatus: "paid",
    createdAt: new Date().toISOString(),
  };

  reservations = [...reservations, reservation];
  persist();
  emit();

  return { ok: true, reservation, bonus };
}

export type RelocateGroupReservationResult =
  | {
      ok: true;
      reservation: SportsReservation;
      notification: ClientNotification;
    }
  | { ok: false; message: string };

/**
 * Reubica una reserva de clase de grupo a otra sesión disponible del mismo
 * deporte. Solo puede hacerlo el monitor asignado a la sesión de origen.
 */
export function relocateGroupClassReservation(input: {
  reservationId: string;
  fromSession: SportSession;
  toSession: SportSession;
  monitorId: string;
  now?: Date;
}): RelocateGroupReservationResult {
  const { reservationId, fromSession, toSession, monitorId } = input;
  const now = input.now ?? new Date();

  if (fromSession.monitorId && fromSession.monitorId !== monitorId) {
    return {
      ok: false,
      message: "No puedes reubicar alumnos de una clase que no tienes asignada.",
    };
  }

  const reservation = reservations.find((item) => item.id === reservationId);
  if (!reservation) {
    return { ok: false, message: "No se ha encontrado la reserva del cliente." };
  }
  if (
    reservation.serviceType !== "group_class" ||
    reservation.sessionId !== fromSession.id
  ) {
    return { ok: false, message: "La reserva no pertenece a esta clase." };
  }
  if (toSession.id === fromSession.id) {
    return { ok: false, message: "Selecciona una clase distinta a la actual." };
  }
  if (toSession.sport !== fromSession.sport) {
    return {
      ok: false,
      message: "La clase de destino debe ser del mismo deporte.",
    };
  }
  if ((toSession as { cancelled?: boolean }).cancelled) {
    return { ok: false, message: "La clase de destino está cancelada." };
  }
  if (combineLocalDateTime(toSession.date, toSession.start).getTime() <= now.getTime()) {
    return {
      ok: false,
      message: "La clase de destino ya ha comenzado. Elige una clase futura.",
    };
  }

  const playerProfile = getSportsProfile(reservation.ownerId, toSession.sport);
  if (playerProfile.questionnaireDone) {
    const levelCheck = validateControlledBooking({
      sport: toSession.sport,
      sessionLevel: toSession.level,
      profile: playerProfile,
    });
    if (!levelCheck.ok) {
      return {
        ok: false,
        message: `No se puede reubicar al cliente en esta clase: ${levelCheck.message}`,
      };
    }
  }

  const clientSex = getClientSexForRules(reservation.ownerId);
  if (clientSex) {
    const categoryCheck = validateCategoryCompatibility(toSession.category, clientSex);
    if (!categoryCheck.ok) {
      return {
        ok: false,
        message: `No se puede reubicar al cliente en esta clase: ${categoryCheck.message}`,
      };
    }
  }

  const targetAttendees = new Set(
    reservations
      .filter(
        (item) =>
          item.serviceType === "group_class" && item.sessionId === toSession.id
      )
      .map((item) => item.ownerId)
  );
  if (targetAttendees.has(reservation.ownerId)) {
    return {
      ok: false,
      message: "El cliente ya tiene una plaza en la clase de destino.",
    };
  }
  if (
    typeof toSession.capacity === "number" &&
    targetAttendees.size >= toSession.capacity
  ) {
    return {
      ok: false,
      message: "La clase de destino no tiene plazas disponibles.",
    };
  }

  const fromTitle = reservation.title;
  const fromDate = reservation.date;
  const fromStart = reservation.start;
  const fromEnd = reservation.end;
  const fromCourt = reservation.court;

  const relocated: SportsReservation = {
    ...reservation,
    serviceType: "group_class",
    sport: toSession.sport,
    title: `${SPORT_INFO[toSession.sport].name} · ${toSession.category} · ${toSession.level}`,
    date: toSession.date,
    start: toSession.start,
    end: toSession.end,
    durationMinutes: toSession.durationMinutes,
    category: toSession.category,
    level: toSession.level,
    court: toSession.court,
    sessionId: toSession.id,
    relocatedFrom: {
      sessionId: fromSession.id,
      title: fromTitle,
      date: fromDate,
      start: fromStart,
      end: fromEnd,
      court: fromCourt,
    },
  };

  reservations = reservations.map((item) =>
    item.id === reservation.id ? relocated : item
  );
  persist();
  emit();

  const dateLabel = formatDateShort(toSession.date);
  const courtLabel = toSession.court ? ` en ${toSession.court}` : "";
  const notification = addClientNotification({
    ownerId: reservation.ownerId,
    kind: "sport_relocation",
    title: `Tu clase de ${SPORT_INFO[toSession.sport].name.toLowerCase()} se ha reubicado`,
    description: `${fromTitle} (${fromStart}) → ${relocated.title} (${toSession.start}–${toSession.end})`,
    detail: `Tu plaza en ${fromTitle} del ${formatDateShort(fromDate)} a las ${fromStart} se ha trasladado a ${relocated.title} el ${dateLabel} de ${toSession.start} a ${toSession.end}${courtLabel}. Si tienes alguna duda, contacta con el centro.`,
    type: "info",
  });

  return { ok: true, reservation: relocated, notification };
}

export function getRemainingBonusSessions(bonus: SportsBonus): number {
  return Math.max(0, bonus.totalSessions - bonus.usedSessions);
}

export function getModalityFromSessions(sessions: number): SportsModality {
  if (sessions >= 8) return "bonus8";
  if (sessions >= 4) return "bonus4";
  return "single";
}

export function getParticipantLabel(participants: ParticipantCount): string {
  if (participants === 1) return "Individual";
  if (participants === 2) return "Pareja";
  return "Trío";
}

export function getModalitySessionsLabel(modality: SportsModality): string {
  return `${getModalitySessions(modality)} ${getModalitySessions(modality) === 1 ? "sesión" : "sesiones"}`;
}

export type { SportType };
