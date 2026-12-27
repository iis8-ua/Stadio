import type { FacilityReservation } from "../../types";
import { combineLocalDateTime } from "./availability";

export type FacilityReservationStatus = "confirmed" | "finished" | "cancelled";

/**
 * Estado de gestión de una reserva de instalación.
 * La cancelación manda sobre el estado temporal y una reserva pasada
 * confirmada se considera finalizada.
 */
export function getFacilityReservationStatus(
  reservation: FacilityReservation,
  now: Date = new Date()
): FacilityReservationStatus {
  if (reservation.status === "cancelled") return "cancelled";
  const end = combineLocalDateTime(reservation.date, reservation.end);
  return end.getTime() < now.getTime() ? "finished" : "confirmed";
}
