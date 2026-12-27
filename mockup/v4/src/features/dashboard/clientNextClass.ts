import type { Booking, GymClass, SportsReservation } from "../../types";
import { combineLocalDateTime } from "../../utils/date";

export interface ClientNextClass {
  source: "gym" | "sports";
  id: string;
  name: string;
  date: string;
  time: string;
  duration: string;
  trainer?: string;
  location?: string;
  booked?: number;
  capacity?: number;
  href: string;
  actionLabel: string;
}

interface Input {
  bookings: Booking[];
  gymClasses: GymClass[];
  sportsReservations: SportsReservation[];
  ownerId: string;
  now?: Date;
}

function parseDurationMinutes(duration: string): number {
  const match = duration.match(/(\d+)\s*min/i);
  return match ? Number(match[1]) : 60;
}

function gymClassCandidate(
  booking: Booking,
  gymClass: GymClass,
  now: Date
): { startAt: number; item: ClientNextClass } | null {
  if (booking.status !== "confirmed") return null;

  const startAt = combineLocalDateTime(gymClass.date, gymClass.time).getTime();
  const endAt = startAt + parseDurationMinutes(gymClass.duration) * 60_000;
  if (endAt <= now.getTime()) return null;

  return {
    startAt,
    item: {
      source: "gym",
      id: gymClass.id,
      name: gymClass.name,
      date: gymClass.date,
      time: gymClass.time,
      duration: gymClass.duration,
      trainer: gymClass.trainer,
      booked: gymClass.booked,
      capacity: gymClass.capacity,
      href: `/client/bookings/${gymClass.id}`,
      actionLabel: "VER CLASE",
    },
  };
}

function sportsClassCandidate(
  reservation: SportsReservation,
  ownerId: string,
  now: Date
): { startAt: number; item: ClientNextClass } | null {
  if (
    reservation.ownerId !== ownerId ||
    reservation.serviceType !== "group_class"
  ) {
    return null;
  }

  const startAt = combineLocalDateTime(reservation.date, reservation.start).getTime();
  const endAt = combineLocalDateTime(reservation.date, reservation.end).getTime();
  if (endAt <= now.getTime()) return null;

  return {
    startAt,
    item: {
      source: "sports",
      id: reservation.id,
      name: reservation.title,
      date: reservation.date,
      time: `${reservation.start}–${reservation.end}`,
      duration: `${reservation.durationMinutes} min`,
      trainer: reservation.trainerName,
      location: reservation.court,
      href: "/client/profile/reservations",
      actionLabel: "VER RESERVA",
    },
  };
}

/** Próxima clase reservada por el cliente, incluyendo clases en curso. */
export function getNextClientClass({
  bookings,
  gymClasses,
  sportsReservations,
  ownerId,
  now = new Date(),
}: Input): ClientNextClass | null {
  const gymById = new Map(gymClasses.map((gymClass) => [gymClass.id, gymClass]));
  const candidates: { startAt: number; item: ClientNextClass }[] = [];

  for (const booking of bookings) {
    const gymClass = gymById.get(booking.classId);
    if (!gymClass) continue;
    const candidate = gymClassCandidate(booking, gymClass, now);
    if (candidate) candidates.push(candidate);
  }

  for (const reservation of sportsReservations) {
    const candidate = sportsClassCandidate(reservation, ownerId, now);
    if (candidate) candidates.push(candidate);
  }

  candidates.sort(
    (a, b) => a.startAt - b.startAt || a.item.id.localeCompare(b.item.id)
  );
  return candidates[0]?.item ?? null;
}
