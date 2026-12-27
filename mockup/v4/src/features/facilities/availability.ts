import type {
  FacilityDefinition,
  FacilityReservation,
  FacilityResource,
  FacilityType,
} from "../../types";
import { getFacilityDefinition, getFacilityResource } from "./facilityConfig";
import { getFacilitySpaces } from "./spacesStore";
import {
  addLocalDays,
  combineLocalDateTime,
  pad2,
  startOfLocalDay,
  startOfLocalMinute,
  toLocalDateKey,
} from "../../utils/date";

export {
  addLocalDays,
  combineLocalDateTime,
  endOfLocalDay,
  pad2,
  parseLocalDateKey,
  startOfLocalDay,
  startOfLocalMinute,
  toLocalDateKey,
} from "../../utils/date";

/** Antelación máxima permitida para reservar una instalación. */
export const MAX_ADVANCE_HOURS = 48;
export const MAX_ADVANCE_MS = MAX_ADVANCE_HOURS * 60 * 60 * 1000;

export interface FacilitySlot {
  start: string;
  end: string;
  durationMinutes: number;
}

export type SlotStatus = "available" | "occupied" | "unavailable";

export interface SlotAvailability {
  status: SlotStatus;
  booked: number;
  capacity: number;
  remaining: number;
  /** Motivo cuando el intervalo no es reservable por tiempo o estado. */
  reason?: "started" | "window" | "space";
}

export interface ReservationDraft {
  facilityType: FacilityType;
  resourceId: string;
  date: string;
  start: string;
  end: string;
}

export interface ClassCourtBlock {
  resourceId: string;
  date: string;
  start: string;
  end: string;
}

/* ----------------------------- Hora local ----------------------------- */

export function parseTimeToMinutes(time: string): number {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

export function minutesToTime(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60) % 24;
  const minutes = totalMinutes % 60;
  return `${pad2(hours)}:${pad2(minutes)}`;
}

/* -------------------------- Generación de slots ------------------------ */

/**
 * Genera intervalos consecutivos desde la apertura hasta el cierre.
 *
 * Si la instalación fija un `lastSlotTime` (por ejemplo, piscina 20:00), se
 * garantiza ese último inicio y se evita cualquier solapamiento con él.
 * En el resto de casos el último inicio es `cierre - duración`.
 */
export function generateFacilitySlots(
  definition: FacilityDefinition,
  durationMinutes: number = definition.slotMinutes
): FacilitySlot[] {
  const first = parseTimeToMinutes(definition.firstSlotTime ?? definition.openTime);
  const close = parseTimeToMinutes(definition.closeTime);
  const duration = durationMinutes;
  const explicitLast = definition.lastSlotTime
    ? parseTimeToMinutes(definition.lastSlotTime)
    : null;
  const last = explicitLast ?? close - duration;
  const slots: FacilitySlot[] = [];

  for (let start = first; start <= last; start += duration) {
    slots.push({
      start: minutesToTime(start),
      end: minutesToTime(start + duration),
      durationMinutes: duration,
    });
  }

  if (explicitLast !== null && slots.length > 0) {
    // Elimina intervalos que solaparían con el último inicio explícito.
    while (slots.length > 0 && parseTimeToMinutes(slots[slots.length - 1].end) > explicitLast) {
      slots.pop();
    }
    const lastStart = slots[slots.length - 1]?.start;
    if (lastStart !== definition.lastSlotTime) {
      slots.push({
        start: minutesToTime(explicitLast),
        end: minutesToTime(explicitLast + duration),
        durationMinutes: duration,
      });
    }
  }

  return slots;
}

export function generateSlotsForType(type: FacilityType, durationMinutes?: number): FacilitySlot[] {
  return generateFacilitySlots(getFacilityDefinition(type), durationMinutes);
}

/* ---------------------------- Regla 48 horas --------------------------- */

export interface BookingWindow {
  from: Date;
  to: Date;
}

/** Ventana de reserva: desde el minuto actual hasta 48 horas después. */
export function getBookingWindow(now: Date = new Date()): BookingWindow {
  return {
    from: startOfLocalMinute(now),
    to: new Date(now.getTime() + MAX_ADVANCE_MS),
  };
}

/**
 * Regla centralizada de antelación.
 * - El inicio no puede ser anterior al minuto actual.
 * - El inicio no puede superar `ahora + 48 h`.
 */
export function isSlotWithinBookingWindow(
  dateKey: string,
  start: string,
  now: Date = new Date()
): boolean {
  const slotStart = combineLocalDateTime(dateKey, start);
  const window = getBookingWindow(now);
  return slotStart.getTime() >= window.from.getTime() && slotStart.getTime() <= window.to.getTime();
}

/** Días con al menos un intervalo válido dentro de las próximas 48 horas. */
export function getBookableDateKeys(
  type: FacilityType,
  now: Date = new Date(),
  durationMinutes?: number
): string[] {
  const definition = getFacilityDefinition(type);
  const slots = generateFacilitySlots(definition, durationMinutes);
  const today = startOfLocalDay(now);
  const keys: string[] = [];

  for (let offset = 0; offset <= 2; offset += 1) {
    const key = toLocalDateKey(addLocalDays(today, offset));
    if (slots.some((slot) => isSlotWithinBookingWindow(key, slot.start, now))) {
      keys.push(key);
    }
  }

  return keys;
}

export function getInitialBookableDate(
  type: FacilityType,
  now: Date = new Date(),
  durationMinutes?: number
): string {
  return getBookableDateKeys(type, now, durationMinutes)[0] ?? toLocalDateKey(now);
}

/* ------------------------------ Ocupación ----------------------------- */

export function timeRangesOverlap(
  aStart: string,
  aEnd: string,
  bStart: string,
  bEnd: string
): boolean {
  const aFrom = parseTimeToMinutes(aStart);
  const aTo = parseTimeToMinutes(aEnd);
  const bFrom = parseTimeToMinutes(bStart);
  const bTo = parseTimeToMinutes(bEnd);
  return aFrom < bTo && bFrom < aTo;
}

/**
 * Ocupación real registrada para un recurso y franja.
 * La validación definitiva se repetirá en backend cuando exista API.
 */
export function getBookedCount(
  definition: FacilityDefinition,
  resourceId: string,
  dateKey: string,
  slot: FacilitySlot,
  reservations: FacilityReservation[]
): number {
  const stored = reservations.filter(
    (reservation) =>
      reservation.status !== "cancelled" &&
      reservation.facilityType === definition.id &&
      reservation.resourceId === resourceId &&
      reservation.date === dateKey &&
      timeRangesOverlap(reservation.start, reservation.end, slot.start, slot.end)
  ).length;

  return Math.min(definition.capacityPerSlot, stored);
}

export function getSlotAvailability(
  definition: FacilityDefinition,
  resource: FacilityResource,
  dateKey: string,
  slot: FacilitySlot,
  reservations: FacilityReservation[],
  now: Date = new Date(),
  classBlocks: ClassCourtBlock[] = []
): SlotAvailability {
  const slotStart = combineLocalDateTime(dateKey, slot.start);
  const window = getBookingWindow(now);

  const space = getFacilitySpaces().find((item) => item.id === resource.id);
  if (space && space.status !== "Disponible") {
    return {
      status: "unavailable",
      booked: 0,
      capacity: definition.capacityPerSlot,
      remaining: 0,
      reason: "space",
    };
  }

  if (slotStart.getTime() < window.from.getTime()) {
    return {
      status: "unavailable",
      booked: 0,
      capacity: definition.capacityPerSlot,
      remaining: 0,
      reason: "started",
    };
  }

  if (slotStart.getTime() > window.to.getTime()) {
    return {
      status: "unavailable",
      booked: 0,
      capacity: definition.capacityPerSlot,
      remaining: 0,
      reason: "window",
    };
  }

  const blockedByClass = classBlocks.some(
    (block) =>
      block.resourceId === resource.id &&
      block.date === dateKey &&
      timeRangesOverlap(block.start, block.end, slot.start, slot.end)
  );
  if (blockedByClass) {
    return {
      status: "occupied",
      booked: definition.capacityPerSlot,
      capacity: definition.capacityPerSlot,
      remaining: 0,
    };
  }

  const booked = getBookedCount(definition, resource.id, dateKey, slot, reservations);
  const remaining = Math.max(0, definition.capacityPerSlot - booked);

  return {
    status: remaining > 0 ? "available" : "occupied",
    booked,
    capacity: definition.capacityPerSlot,
    remaining,
  };
}

export interface ResourceDaySummary {
  totalSlots: number;
  availableSlots: number;
  fullyBooked: boolean;
}

export function getResourceDaySummary(
  definition: FacilityDefinition,
  resource: FacilityResource,
  dateKey: string,
  reservations: FacilityReservation[],
  now: Date = new Date(),
  durationMinutes?: number,
  classBlocks: ClassCourtBlock[] = []
): ResourceDaySummary {
  const slots = generateFacilitySlots(definition, durationMinutes);
  let availableSlots = 0;

  for (const slot of slots) {
    const availability = getSlotAvailability(
      definition,
      resource,
      dateKey,
      slot,
      reservations,
      now,
      classBlocks
    );
    if (availability.status === "available") availableSlots += 1;
  }

  return {
    totalSlots: slots.length,
    availableSlots,
    fullyBooked: slots.length > 0 && availableSlots === 0,
  };
}

/* --------------------------- Validación final -------------------------- */

export type ReservationValidation =
  | {
      ok: true;
      definition: FacilityDefinition;
      resource: FacilityResource;
      slot: FacilitySlot;
      price?: number;
    }
  | { ok: false; code: "invalid" | "started" | "window" | "full" | "duplicate"; message: string };

/**
 * Validación reutilizable que debe repetirse al confirmar (no solo al pintar).
 * El backend repetirá estas mismas comprobaciones de forma transaccional.
 */
export function validateFacilityReservation(
  draft: ReservationDraft,
  reservations: FacilityReservation[],
  ownerId: string,
  now: Date = new Date(),
  classBlocks: ClassCourtBlock[] = []
): ReservationValidation {
  const definition = getFacilityDefinition(draft.facilityType);
  const resource = getFacilityResource(draft.facilityType, draft.resourceId);

  if (!resource) {
    return { ok: false, code: "invalid", message: "La instalación seleccionada no existe." };
  }

  const duration = parseTimeToMinutes(draft.end) - parseTimeToMinutes(draft.start);
  const allowedDurations = definition.durationOptions?.map((option) => option.minutes) ?? [
    definition.slotMinutes,
  ];

  if (!allowedDurations.includes(duration)) {
    return {
      ok: false,
      code: "invalid",
      message: "La duración seleccionada no está permitida para esta instalación.",
    };
  }

  const slots = generateFacilitySlots(definition, duration);
  const slot = slots.find((item) => item.start === draft.start && item.end === draft.end);

  if (!slot) {
    return { ok: false, code: "invalid", message: "El horario seleccionado no es válido para esta instalación." };
  }

  const slotStart = combineLocalDateTime(draft.date, slot.start);
  const window = getBookingWindow(now);

  if (slotStart.getTime() < window.from.getTime()) {
    return { ok: false, code: "started", message: "Ese horario ya ha comenzado. Elige otro intervalo." };
  }

  if (slotStart.getTime() > window.to.getTime()) {
    return {
      ok: false,
      code: "window",
      message: `Solo puedes reservar con un máximo de ${MAX_ADVANCE_HOURS} horas de antelación.`,
    };
  }

  const classConflict = classBlocks.some(
    (block) =>
      block.resourceId === resource.id &&
      block.date === draft.date &&
      timeRangesOverlap(block.start, block.end, slot.start, slot.end)
  );
  if (classConflict) {
    return {
      ok: false,
      code: "full",
      message: "Ese intervalo está ocupado por una clase deportiva.",
    };
  }

  const availability = getSlotAvailability(
    definition,
    resource,
    draft.date,
    slot,
    reservations,
    now,
    classBlocks
  );
  if (availability.status === "occupied") {
    return {
      ok: false,
      code: "full",
      message:
        definition.capacityPerSlot === 1
          ? "Ese intervalo ya está ocupado. Elige otro horario."
          : "Ese intervalo ya está completo. Elige otro horario.",
    };
  }

  const duplicate = reservations.some(
    (reservation) =>
      reservation.status !== "cancelled" &&
      reservation.ownerId === ownerId &&
      reservation.resourceId === resource.id &&
      reservation.date === draft.date &&
      timeRangesOverlap(reservation.start, reservation.end, slot.start, slot.end)
  );

  if (duplicate) {
    return { ok: false, code: "duplicate", message: "Ya tienes una reserva en ese horario para este recurso." };
  }

  const price =
    definition.durationOptions?.find((option) => option.minutes === duration)?.price ?? definition.price;

  return { ok: true, definition, resource, slot, price };
}
