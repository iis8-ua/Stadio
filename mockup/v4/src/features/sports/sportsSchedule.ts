import type {
  SportClassTemplate,
  SportSession,
  SportsModality,
  SportsReservation,
  SportsTrainer,
  SportType,
} from "../../types";
import {
  addLocalDays,
  combineLocalDateTime,
  parseLocalDateKey,
  startOfLocalDay,
  toLocalDateKey,
} from "../../utils/date";
import {
  MAX_ADVANCE_HOURS,
  isSlotWithinBookingWindow,
  minutesToTime,
  parseTimeToMinutes,
} from "../facilities/availability";
import {
  ENGLISH_PERSONAL_TRAINING_RATES,
  NORMAL_PERSONAL_TRAINING_RATES,
  PERSONAL_TRAINING_DURATION,
  getModalitySessions,
  type ParticipantCount,
} from "./sportsConfig";
import { applyFacilityAssignments } from "./sportsFacilityAssignments";

/* ----------------------------- Semana ----------------------------- */

export function getWeekStart(date: Date = new Date()): Date {
  const start = startOfLocalDay(date);
  const offset = (start.getDay() + 6) % 7;
  start.setDate(start.getDate() - offset);
  return start;
}

export function getWeekDateKeys(weekStart: Date): string[] {
  return Array.from({ length: 6 }, (_, index) => toLocalDateKey(addLocalDays(weekStart, index)));
}

export function generateSessionsForWeek(
  templates: SportClassTemplate[],
  weekStart: Date
): SportSession[] {
  const sessions = templates.map((template) => {
    const date = toLocalDateKey(addLocalDays(weekStart, template.day));
    return {
      id: `${template.id}-${date}`,
      templateId: template.id,
      sport: template.sport,
      category: template.category,
      level: template.level,
      date,
      start: template.start,
      end: template.end,
      durationMinutes: template.durationMinutes,
      court: template.court,
      monitorId: template.monitorId,
      capacity: template.capacity,
      price: template.price,
    };
  });
  return applyFacilityAssignments(sessions);
}

/* --------------------- Disponibilidad de clases -------------------- */

export type GroupSessionStatus = "available" | "full" | "started" | "window";

export interface GroupSessionAvailability {
  status: GroupSessionStatus;
  booked: number;
  capacity?: number | null;
  remaining?: number;
  pendingCapacity: boolean;
}

export function getGroupSessionAvailability(
  session: SportSession,
  reservations: SportsReservation[],
  now: Date = new Date()
): GroupSessionAvailability {
  const start = combineLocalDateTime(session.date, session.start);
  const booked = reservations.filter(
    (reservation) =>
      reservation.serviceType === "group_class" &&
      reservation.sessionId === session.id
  ).length;

  if (start.getTime() < new Date(now).setSeconds(0, 0)) {
    return { status: "started", booked, capacity: session.capacity, pendingCapacity: session.capacity === undefined };
  }

  if (!isSlotWithinBookingWindow(session.date, session.start, now)) {
    return { status: "window", booked, capacity: session.capacity, pendingCapacity: session.capacity === undefined };
  }

  if (session.capacity === null) {
    return { status: "available", booked, capacity: null, pendingCapacity: false };
  }

  if (session.capacity === undefined) {
    return { status: "available", booked, capacity: undefined, pendingCapacity: true };
  }

  const remaining = Math.max(0, session.capacity - booked);
  return {
    status: remaining > 0 ? "available" : "full",
    booked,
    capacity: session.capacity,
    remaining,
    pendingCapacity: false,
  };
}

export type GroupClassValidation =
  | { ok: true; availability: GroupSessionAvailability }
  | { ok: false; message: string };

export function validateGroupClassReservation(
  session: SportSession,
  reservations: SportsReservation[],
  ownerId: string,
  now: Date = new Date()
): GroupClassValidation {
  const availability = getGroupSessionAvailability(session, reservations, now);

  if (availability.status === "started") {
    return { ok: false, message: "Esta sesión ya ha comenzado." };
  }
  if (availability.status === "window") {
    return {
      ok: false,
      message: `Solo puedes reservar sesiones con un máximo de ${MAX_ADVANCE_HOURS} horas de antelación.`,
    };
  }
  if (availability.status === "full") {
    return { ok: false, message: "Esta sesión está completa." };
  }

  const duplicate = reservations.some(
    (reservation) =>
      reservation.ownerId === ownerId &&
      reservation.serviceType === "group_class" &&
      reservation.sessionId === session.id
  );

  if (duplicate) {
    return { ok: false, message: "Ya tienes una reserva para esta sesión." };
  }

  return { ok: true, availability };
}

/* ------------------ Entrenamientos personales --------------------- */

export interface TrainerSlot {
  start: string;
  end: string;
  durationMinutes: number;
}

function timeRangesOverlap(aStart: string, aEnd: string, bStart: string, bEnd: string): boolean {
  return (
    parseTimeToMinutes(aStart) < parseTimeToMinutes(bEnd) &&
    parseTimeToMinutes(bStart) < parseTimeToMinutes(aEnd)
  );
}

function weekdayIndex(dateKey: string): number {
  return (parseLocalDateKey(dateKey).getDay() + 6) % 7;
}

/**
 * Franjas de 60 min dentro de la disponibilidad configurada del entrenador.
 * Se excluyen solapamientos con entrenamientos personales ya reservados.
 */
export function getTrainerSlots(
  trainer: SportsTrainer,
  sport: SportType,
  dateKey: string,
  reservations: SportsReservation[],
  now: Date = new Date()
): TrainerSlot[] {
  if (!trainer.sports.includes(sport)) return [];

  const day = weekdayIndex(dateKey);
  const ranges = trainer.availability.filter((range) => range.day === day);
  const slots = new Map<string, TrainerSlot>();

  for (const range of ranges) {
    let cursor = parseTimeToMinutes(range.start);
    const end = parseTimeToMinutes(range.end);

    while (cursor + PERSONAL_TRAINING_DURATION <= end) {
      const start = minutesToTime(cursor);
      const slotEnd = minutesToTime(cursor + PERSONAL_TRAINING_DURATION);

      if (isSlotWithinBookingWindow(dateKey, start, now)) {
        const overlaps = reservations.some(
          (reservation) =>
            reservation.serviceType === "personal_training" &&
            reservation.trainerId === trainer.id &&
            reservation.date === dateKey &&
            timeRangesOverlap(reservation.start, reservation.end, start, slotEnd)
        );

        if (!overlaps) {
          slots.set(start, {
            start,
            end: slotEnd,
            durationMinutes: PERSONAL_TRAINING_DURATION,
          });
        }
      }

      cursor += PERSONAL_TRAINING_DURATION;
    }
  }

  return [...slots.values()].sort((a, b) => a.start.localeCompare(b.start));
}

export function getTrainerBookableDates(
  trainer: SportsTrainer,
  sport: SportType,
  reservations: SportsReservation[],
  now: Date = new Date()
): string[] {
  const today = startOfLocalDay(now);
  const dates: string[] = [];

  for (let offset = 0; offset <= 2; offset += 1) {
    const dateKey = toLocalDateKey(addLocalDays(today, offset));
    if (getTrainerSlots(trainer, sport, dateKey, reservations, now).length > 0) {
      dates.push(dateKey);
    }
  }

  return dates;
}

export interface PersonalTrainingPrice {
  price: number;
  sessions: number;
}

export function getPersonalTrainingPrice(
  participants: ParticipantCount,
  modality: SportsModality,
  start: string,
  english = false
): PersonalTrainingPrice | null {
  const rates = english ? ENGLISH_PERSONAL_TRAINING_RATES : NORMAL_PERSONAL_TRAINING_RATES;
  const sessions = getModalitySessions(modality);

  if (modality === "single") {
    return { price: rates.single[participants], sessions };
  }

  const bonus = modality === "bonus4" ? rates.bonus4 : rates.bonus8;
  if (!bonus) return null;

  const before17 = parseTimeToMinutes(start) < 17 * 60;
  return {
    price: before17 ? bonus.before17[participants] : bonus.after17[participants],
    sessions,
  };
}

export interface PersonalTrainingDraft {
  sport: SportType;
  trainerId: string;
  participants: ParticipantCount;
  modality: SportsModality;
  date: string;
  start: string;
}

export type PersonalTrainingValidation =
  | {
      ok: true;
      trainer: SportsTrainer;
      slot: TrainerSlot;
      price: number;
      sessions: number;
    }
  | { ok: false; message: string };

export function validatePersonalTrainingBooking(
  draft: PersonalTrainingDraft,
  trainers: SportsTrainer[],
  reservations: SportsReservation[],
  now: Date = new Date()
): PersonalTrainingValidation {
  const trainer = trainers.find((item) => item.id === draft.trainerId);
  if (!trainer) return { ok: false, message: "Selecciona un entrenador disponible." };

  if (!trainer.sports.includes(draft.sport)) {
    return { ok: false, message: "El entrenador seleccionado no imparte este deporte." };
  }

  if (draft.modality === "bonus8" && !NORMAL_PERSONAL_TRAINING_RATES.bonus8) {
    return { ok: false, message: "El bono de 8 sesiones no está disponible." };
  }

  const slots = getTrainerSlots(trainer, draft.sport, draft.date, reservations, now);
  const slot = slots.find((item) => item.start === draft.start);

  if (!slot) {
    return {
      ok: false,
      message: "Ese horario ya no está disponible. Elige otra fecha u hora.",
    };
  }

  const priceInfo = getPersonalTrainingPrice(draft.participants, draft.modality, slot.start);
  if (!priceInfo) {
    return { ok: false, message: "No hay una tarifa configurada para esta modalidad." };
  }

  return {
    ok: true,
    trainer,
    slot,
    price: priceInfo.price,
    sessions: priceInfo.sessions,
  };
}
