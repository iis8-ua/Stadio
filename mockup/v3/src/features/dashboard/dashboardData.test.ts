import { describe, expect, it } from "vitest";
import type { Client, FacilityReservation, GymClass, SportsReservation } from "../../types";
import {
  buildUpcomingReservations,
  classStatus,
  countTodayReservations,
} from "./dashboardData";

const now = new Date("2026-11-05T10:00:00");

function gymClass(overrides: Partial<GymClass> = {}): GymClass {
  return {
    id: "class-1",
    name: "Boxeo",
    day: "J",
    date: "2026-11-05",
    time: "11:00",
    duration: "50 min",
    trainer: "Diego",
    room: "Sala A",
    capacity: 16,
    booked: 13,
    description: "",
    ...overrides,
  };
}

function facility(overrides: Partial<FacilityReservation> = {}): FacilityReservation {
  return {
    id: "facility-1",
    ownerId: "c1",
    facilityType: "padel",
    resourceId: "padel-1",
    resourceName: "Pádel 1",
    date: "2026-11-05",
    start: "12:00",
    end: "13:00",
    durationMinutes: 60,
    paymentStatus: "paid",
    status: "confirmed",
    createdAt: "2026-11-01T10:00:00.000Z",
    ...overrides,
  };
}

function sport(overrides: Partial<SportsReservation> = {}): SportsReservation {
  return {
    id: "sport-1",
    ownerId: "c2",
    serviceType: "group_class",
    sport: "tennis",
    title: "Escuela de tenis",
    date: "2026-11-05",
    start: "11:00",
    end: "12:00",
    durationMinutes: 60,
    court: "Tenis 1",
    paymentStatus: "paid",
    createdAt: "2026-11-01T10:00:00.000Z",
    ...overrides,
  };
}

const clients = [{ id: "c1", name: "Cliente Uno" }, { id: "c2", name: "Cliente Dos" }] as Client[];

describe("dashboard operativo", () => {
  it("calcula el estado de las clases y excluye las canceladas", () => {
    expect(classStatus(gymClass({ time: "11:00" }), now)).toBe("scheduled");
    expect(classStatus(gymClass({ time: "09:30", duration: "60 min" }), now)).toBe("live");
    expect(classStatus(gymClass({ time: "08:00", duration: "30 min" }), now)).toBe("finished");
    expect(classStatus({ ...gymClass(), cancelled: true } as GymClass, now)).toBe("cancelled");
  });

  it("cuenta reservas de hoy sin canceladas", () => {
    const count = countTodayReservations(
      [facility(), facility({ id: "cancelled", status: "cancelled" })],
      [sport()],
      "2026-11-05",
      now
    );
    expect(count).toBe(2);
  });

  it("ordena y limita las próximas reservas excluyendo canceladas y pasadas", () => {
    const upcoming = buildUpcomingReservations(
      [
        facility({ id: "future", start: "12:00", end: "13:00" }),
        facility({ id: "cancelled", start: "13:00", end: "14:00", status: "cancelled" }),
        facility({ id: "past", start: "08:00", end: "09:00" }),
      ],
      [sport({ id: "sport-future", start: "11:00", end: "12:00", sessionId: "seed-session-2026-11-05" })],
      clients,
      now,
      3
    );
    expect(upcoming.map((item) => item.id)).toEqual(["sport-sport-future", "facility-future"]);
    expect(upcoming[0].clientName).toBe("Cliente Dos");
    expect(upcoming[0].href).toBe("/admin/sports?session=seed-session-2026-11-05");
  });
});
