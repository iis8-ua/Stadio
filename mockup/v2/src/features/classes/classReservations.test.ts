import { describe, expect, it } from "vitest";
import type { AdminBooking } from "../../data/adminBookings";
import { getClassOccupancy, getOccupancyByClass, isClassBookingActive } from "./classReservations";

function booking(overrides: Partial<AdminBooking> = {}): AdminBooking {
  return {
    id: "booking-1",
    clientId: "c1",
    clientName: "Cliente de prueba",
    classId: "spinning-2026-11-02",
    className: "Spinning",
    trainer: "Carlos",
    room: "Sala A",
    date: "2026-11-02",
    time: "18:30",
    status: "Completada",
    ...overrides,
  };
}

describe("class reservations", () => {
  it("excluye las canceladas de la ocupación", () => {
    const bookings = [
      booking({ id: "b1" }),
      booking({ id: "b2", status: "Finalizada" }),
      booking({ id: "b4", status: "Cancelada" }),
    ];
    expect(getClassOccupancy(bookings, "spinning-2026-11-02")).toBe(2);
    expect(getOccupancyByClass(bookings).get("spinning-2026-11-02")).toBe(2);
  });

  it("separa las sesiones por id y no mezcla una clase recurrente", () => {
    const bookings = [
      booking({ id: "b1", classId: "spinning-2026-11-02" }),
      booking({ id: "b2", classId: "spinning-2026-11-09" }),
      booking({ id: "b3", classId: "spinning-2026-11-09" }),
    ];
    expect(getClassOccupancy(bookings, "spinning-2026-11-02")).toBe(1);
    expect(getClassOccupancy(bookings, "spinning-2026-11-09")).toBe(2);
  });

  it("distingue reservas activas de finalizadas y canceladas", () => {
    expect(isClassBookingActive(booking({ status: "Completada" }))).toBe(true);
    expect(isClassBookingActive(booking({ status: "Finalizada" }))).toBe(false);
    expect(isClassBookingActive(booking({ status: "Cancelada" }))).toBe(false);
  });
});
