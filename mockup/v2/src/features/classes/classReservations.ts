import type { AdminBooking } from "../../data/adminBookings";

/** Una reserva cancelada no ocupa plaza. */
export function isClassBookingOccupied(booking: AdminBooking): boolean {
  return booking.status !== "Cancelada";
}

/** Reservas vigentes: completadas, nunca finalizadas ni canceladas. */
export function isClassBookingActive(booking: AdminBooking): boolean {
  return booking.status === "Completada";
}

/** Plazas ocupadas de una sesión concreta, excluyendo cancelaciones. */
export function getClassOccupancy(bookings: AdminBooking[], classId: string): number {
  return bookings.filter(
    (booking) => booking.classId === classId && isClassBookingOccupied(booking)
  ).length;
}

/** Ocupación agrupada por id de sesión para el calendario administrativo. */
export function getOccupancyByClass(bookings: AdminBooking[]): Map<string, number> {
  const result = new Map<string, number>();
  for (const booking of bookings) {
    if (!isClassBookingOccupied(booking)) continue;
    result.set(booking.classId, (result.get(booking.classId) ?? 0) + 1);
  }
  return result;
}
