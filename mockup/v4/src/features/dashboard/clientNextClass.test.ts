import { describe, expect, it } from "vitest";
import type { Booking, GymClass, SportsReservation } from "../../types";
import { getNextClientClass } from "./clientNextClass";

function gymClass(overrides: Partial<GymClass> & { id: string }): GymClass {
  return {
    name: "Spinning",
    day: "L",
    date: "2026-12-21",
    time: "18:30",
    duration: "45 min",
    trainer: "Carlos",
    room: "Sala A",
    capacity: 20,
    booked: 12,
    description: "",
    ...overrides,
  };
}

function booking(overrides: Partial<Booking> & { id: string; classId: string }): Booking {
  return {
    className: "Spinning",
    day: "L",
    date: "2026-12-21",
    time: "18:30",
    trainer: "Carlos",
    month: "DICIEMBRE 2026",
    status: "confirmed",
    ...overrides,
  };
}

function sportsReservation(
  overrides: Partial<SportsReservation> & { id: string; ownerId: string }
): SportsReservation {
  return {
    serviceType: "group_class",
    sport: "padel",
    title: "Pádel · Femenino · Iniciación",
    date: "2026-12-20",
    start: "18:30",
    end: "19:20",
    durationMinutes: 50,
    court: "Pista 2",
    paymentStatus: "paid",
    createdAt: "2026-12-01T10:00:00.000Z",
    ...overrides,
  };
}

describe("getNextClientClass", () => {
  it("elige la próxima clase reservada y descarta canceladas, finalizadas y sin clase", () => {
    const now = new Date(2026, 11, 20, 18, 0);
    const upcomingEarly = gymClass({
      id: "hiit-2026-12-20",
      name: "HIIT",
      date: "2026-12-20",
      time: "19:00",
      duration: "60 min",
      trainer: "Diego",
      booked: 15,
      capacity: 24,
    });
    const upcomingLate = gymClass({ id: "spinning-2026-12-21" });
    const ended = gymClass({
      id: "yoga-2026-12-20",
      name: "Yoga",
      date: "2026-12-20",
      time: "17:00",
      duration: "45 min",
    });
    const pastOrCancelled = getNextClientClass({
      now,
      ownerId: "c1",
      gymClasses: [upcomingLate, ended, upcomingEarly],
      bookings: [
        booking({ id: "b-ended", classId: ended.id }),
        booking({
          id: "b-cancelled",
          classId: upcomingEarly.id,
          status: "cancelled",
        }),
        booking({ id: "b-orphan", classId: "no-existe" }),
      ],
      sportsReservations: [],
    });
    expect(pastOrCancelled).toBeNull();

    const withConfirmed = getNextClientClass({
      now,
      ownerId: "c1",
      gymClasses: [upcomingLate, ended, upcomingEarly],
      bookings: [
        booking({ id: "b-late", classId: upcomingLate.id }),
        booking({ id: "b-early", classId: upcomingEarly.id }),
        booking({ id: "b-ended", classId: ended.id }),
      ],
      sportsReservations: [],
    });
    expect(withConfirmed).toMatchObject({
      source: "gym",
      id: "hiit-2026-12-20",
      name: "HIIT",
      time: "19:00",
      duration: "60 min",
      trainer: "Diego",
      booked: 15,
      capacity: 24,
      href: "/client/bookings/hiit-2026-12-20",
      actionLabel: "VER CLASE",
    });
  });

  it("mantiene una clase en curso hasta que finaliza", () => {
    const gym = gymClass({
      id: "spinning-2026-12-20",
      date: "2026-12-20",
      time: "19:00",
      duration: "60 min",
    });
    const input = {
      ownerId: "c1",
      gymClasses: [gym],
      bookings: [booking({ id: "b1", classId: gym.id })],
      sportsReservations: [],
    };
    expect(getNextClientClass({ ...input, now: new Date(2026, 11, 20, 19, 30) })?.id).toBe(gym.id);
    expect(getNextClientClass({ ...input, now: new Date(2026, 11, 20, 20, 1) })).toBeNull();
  });

  it("compara clases de Clases y Deportes y descarta reservas ajenas o entrenamientos", () => {
    const now = new Date(2026, 11, 20, 17, 0);
    const gym = gymClass({ id: "spinning-2026-12-20", time: "19:00" });
    const result = getNextClientClass({
      now,
      ownerId: "c1",
      gymClasses: [gym],
      bookings: [booking({ id: "b-gym", classId: gym.id })],
      sportsReservations: [
        sportsReservation({ id: "other-client", ownerId: "c2", start: "17:15", end: "18:05" }),
        sportsReservation({
          id: "pt-own",
          ownerId: "c1",
          serviceType: "personal_training",
          title: "Tenis · Entrenamiento personal",
          start: "17:30",
          end: "18:30",
        }),
        sportsReservation({
          id: "sports-own",
          ownerId: "c1",
          start: "18:30",
          end: "19:20",
          court: "Pista 2",
        }),
      ],
    });
    expect(result).toEqual({
      source: "sports",
      id: "sports-own",
      name: "Pádel · Femenino · Iniciación",
      date: "2026-12-20",
      time: "18:30–19:20",
      duration: "50 min",
      trainer: undefined,
      location: "Pista 2",
      href: "/client/profile/reservations",
      actionLabel: "VER RESERVA",
    });
  });

  it("devuelve null cuando no hay reservas próximas", () => {
    expect(
      getNextClientClass({
        now: new Date(2026, 11, 20, 18, 0),
        ownerId: "c1",
        gymClasses: [],
        bookings: [],
        sportsReservations: [],
      })
    ).toBeNull();
  });
});
