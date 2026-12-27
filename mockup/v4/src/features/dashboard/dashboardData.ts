import type { Client, FacilityReservation, GymClass, SportsReservation } from "../../types";
import { getFacilityReservationStatus } from "../facilities/adminReservations";
import { getFacilityLabel } from "../facilities/facilityConfig";

export type DashboardClassStatus = "scheduled" | "live" | "finished" | "cancelled";

export function parseDurationMinutes(duration: string): number {
  const value = Number.parseInt(duration, 10);
  return Number.isFinite(value) ? value : 60;
}

export function localDateTime(date: string, time: string): Date {
  return new Date(`${date}T${time}:00`);
}

export function classStatus(gymClass: GymClass, now = new Date()): DashboardClassStatus {
  if ((gymClass as GymClass & { cancelled?: boolean }).cancelled) return "cancelled";
  const start = localDateTime(gymClass.date, gymClass.time);
  const end = new Date(start.getTime() + parseDurationMinutes(gymClass.duration) * 60 * 1000);
  if (now < start) return "scheduled";
  if (now <= end) return "live";
  return "finished";
}

export interface DashboardReservation {
  id: string;
  source: "facility" | "sport";
  typeLabel: string;
  resource: string;
  title: string;
  clientName: string;
  date: string;
  start: string;
  end: string;
  status: string;
  href: string;
  sessionId?: string;
}

function clientName(clients: Client[], ownerId: string): string {
  return clients.find((client) => client.id === ownerId)?.name ?? "Cliente";
}

export function buildUpcomingReservations(
  facilityReservations: FacilityReservation[],
  sportsReservations: SportsReservation[],
  clients: Client[],
  now = new Date(),
  limit = 5
): DashboardReservation[] {
  const reservations: DashboardReservation[] = [];

  for (const reservation of facilityReservations) {
    const status = getFacilityReservationStatus(reservation, now);
    if (status !== "confirmed") continue;
    const end = localDateTime(reservation.date, reservation.end);
    if (end < now) continue;
    reservations.push({
      id: `facility-${reservation.id}`,
      source: "facility",
      typeLabel: getFacilityLabel(reservation.facilityType),
      resource: reservation.resourceName,
      title: `${getFacilityLabel(reservation.facilityType)} · ${reservation.resourceName}`,
      clientName: clientName(clients, reservation.ownerId),
      date: reservation.date,
      start: reservation.start,
      end: reservation.end,
      status: "Confirmada",
      href: "/admin/bookings",
    });
  }

  for (const reservation of sportsReservations) {
    const end = localDateTime(reservation.date, reservation.end);
    if (end < now) continue;
    reservations.push({
      id: `sport-${reservation.id}`,
      source: "sport",
      typeLabel: reservation.sport === "padel" ? "Pádel" : "Tenis",
      resource: reservation.court ?? reservation.title,
      title: reservation.title,
      clientName: clientName(clients, reservation.ownerId),
      date: reservation.date,
      start: reservation.start,
      end: reservation.end,
      status: reservation.paymentStatus === "paid" ? "Confirmada" : "Pendiente",
      href: reservation.sessionId
        ? `/admin/sports?session=${encodeURIComponent(reservation.sessionId)}`
        : "/admin/sports",
      sessionId: reservation.sessionId,
    });
  }

  return reservations
    .sort((a, b) => `${a.date}T${a.start}`.localeCompare(`${b.date}T${b.start}`))
    .slice(0, limit);
}

export function countTodayReservations(
  facilityReservations: FacilityReservation[],
  sportsReservations: SportsReservation[],
  today: string,
  now = new Date()
): number {
  const facilities = facilityReservations.filter(
    (reservation) =>
      reservation.date === today &&
      getFacilityReservationStatus(reservation, now) !== "cancelled"
  ).length;
  const sports = sportsReservations.filter((reservation) => reservation.date === today).length;
  return facilities + sports;
}
