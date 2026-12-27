import { useSyncExternalStore } from "react";
import type { FacilityReservation } from "../../types";
import { currentClient } from "../../data/users";
import {
  addLocalDays,
  startOfLocalDay,
  toLocalDateKey,
  validateFacilityReservation,
  type ReservationDraft,
} from "./availability";
import { getFacilityDefinition, getFacilityResource } from "./facilityConfig";
import { getSportCourtBlocks } from "../sports/sportsCourtBlocks";

/**
 * Store en memoria + localStorage de reservas de instalaciones.
 *
 * Cada reserva guarda `ownerId`; la UI siempre filtra por el cliente actual.
 * No hay endpoints ficticios: cuando exista backend, este módulo se sustituirá
 * por llamadas a Laravel y la validación definitiva se hará en servidor.
 */
const STORAGE_KEY = "stadio.facilityReservations.v1";

function normalizeReservation(value: unknown): FacilityReservation | null {
  if (!value || typeof value !== "object") return null;
  const reservation = value as Partial<FacilityReservation>;
  const valid =
    typeof reservation.id === "string" &&
    typeof reservation.ownerId === "string" &&
    typeof reservation.facilityType === "string" &&
    typeof reservation.resourceId === "string" &&
    typeof reservation.resourceName === "string" &&
    typeof reservation.date === "string" &&
    typeof reservation.start === "string" &&
    typeof reservation.end === "string" &&
    typeof reservation.durationMinutes === "number";

  if (!valid) return null;

  // Las reservas antiguas con pago pendiente se migran a pagadas: en STADIO
  // el pago se realiza en el momento de confirmar la reserva.
  return {
    ...(reservation as FacilityReservation),
    paymentStatus: "paid",
    status: reservation.status === "cancelled" ? "cancelled" : "confirmed",
  };
}

function readStored(): FacilityReservation[] | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    return parsed
      .map(normalizeReservation)
      .filter((reservation): reservation is FacilityReservation => reservation !== null);
  } catch {
    return null;
  }
}

function demoReservation(
  id: string,
  facilityType: FacilityReservation["facilityType"],
  resourceId: string,
  date: string,
  start: string,
  end: string,
  durationMinutes = getFacilityDefinition(facilityType).slotMinutes,
  ownerId = currentClient.id
): FacilityReservation {
  const definition = getFacilityDefinition(facilityType);
  const resource = getFacilityResource(facilityType, resourceId);
  const price =
    definition.durationOptions?.find((option) => option.minutes === durationMinutes)?.price ??
    definition.price;
  return {
    id,
    ownerId,
    facilityType,
    resourceId,
    resourceName: resource?.name ?? resourceId,
    date,
    start,
    end,
    durationMinutes,
    price,
    paymentStatus: "paid",
    status: "confirmed",
    createdAt: new Date().toISOString(),
  };
}

/**
 * Reservas de ejemplo del cliente de demostración.
 * Sirven para que «Mis reservas» tenga contenido desde el primer arranque.
 */
function seedDemoReservations(): FacilityReservation[] {
  const today = startOfLocalDay(new Date());
  const day = (offset: number) => toLocalDateKey(addLocalDays(today, offset));

  return [
    demoReservation("fr-demo-1", "padel", "padel-3", day(-9), "18:30", "20:00", 90),
    demoReservation("fr-demo-2", "pool", "pool-1", day(-3), "07:30", "08:30"),
    demoReservation("fr-demo-3", "playground", "playground", day(-1), "17:30", "18:00"),
    demoReservation("fr-demo-4", "tennis", "tennis-1", day(1), "11:30", "12:30"),
    demoReservation("fr-demo-5", "padel", "padel-1", day(1), "09:30", "10:30"),
    demoReservation("fr-demo-6", "padel", "padel-2", day(0), "10:30", "11:30", 60, "c2"),
    demoReservation("fr-demo-7", "tennis", "tennis-1", day(0), "12:30", "13:30", 60, "c3"),
    demoReservation("fr-demo-8", "pool", "pool-3", day(0), "08:30", "09:30", 60, "c4"),
    demoReservation("fr-demo-9", "playground", "playground", day(0), "18:00", "18:30", 30, "c5"),
  ];
}

const stored = readStored();
let reservations: FacilityReservation[] = stored ?? seedDemoReservations();
const listeners = new Set<() => void>();

function persist(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(reservations));
  } catch {
    /* almacenamiento no disponible */
  }
}

if (stored === null) persist();

function emit(): void {
  for (const listener of listeners) listener();
}

export function subscribeFacilityReservations(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getFacilityReservations(): FacilityReservation[] {
  return reservations;
}

/** Hook reactivo para leer las reservas guardadas. */
export function useFacilityReservations(): FacilityReservation[] {
  return useSyncExternalStore(
    subscribeFacilityReservations,
    getFacilityReservations,
    getFacilityReservations
  );
}

export function getReservationsForOwner(ownerId: string): FacilityReservation[] {
  return reservations.filter((reservation) => reservation.ownerId === ownerId);
}

export type CreateFacilityReservationResult =
  | { ok: true; reservation: FacilityReservation }
  | { ok: false; code: "invalid" | "started" | "window" | "full" | "duplicate"; message: string };

/**
 * Crea una reserva pagada en el momento de la confirmación.
 *
 * La demo no procesa un cobro real, pero el modelo no contempla reservas
 * pendientes de pago: la reserva nace confirmada y pagada.
 */
export function createFacilityReservation(
  draft: ReservationDraft,
  ownerId: string,
  now: Date = new Date()
): CreateFacilityReservationResult {
  const classBlocks =
    draft.facilityType === "padel" || draft.facilityType === "tennis"
      ? getSportCourtBlocks(draft.date, draft.date)
      : [];
  const validation = validateFacilityReservation(
    draft,
    reservations,
    ownerId,
    now,
    classBlocks
  );

  if (!validation.ok) {
    return { ok: false, code: validation.code, message: validation.message };
  }

  const reservation: FacilityReservation = {
    id: `fr-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    ownerId,
    facilityType: draft.facilityType,
    resourceId: validation.resource.id,
    resourceName: validation.resource.name,
    date: draft.date,
    start: validation.slot.start,
    end: validation.slot.end,
    durationMinutes: validation.slot.durationMinutes,
    price: validation.price,
    paymentStatus: "paid",
    status: "confirmed",
    createdAt: new Date().toISOString(),
  };

  reservations = [...reservations, reservation];
  persist();
  emit();

  return { ok: true, reservation };
}

/** Cancela una reserva sin eliminarla del histórico. */
export function cancelFacilityReservation(id: string): void {
  reservations = reservations.map((reservation) =>
    reservation.id === id
      ? { ...reservation, status: "cancelled" as const }
      : reservation
  );
  persist();
  emit();
}
