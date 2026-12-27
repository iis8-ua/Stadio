import { describe, expect, it } from "vitest";
import {
  getDefaultSelectedDate,
  getSessionOccupancy,
  getSessionReservations,
  getSportsWeekSummary,
} from "./sportsMonitorData";
import type { SportSession, SportsReservation } from "../../types";

function session(overrides: Partial<SportSession> = {}): SportSession {
  return {
    id: "session-1",
    templateId: "template-1",
    sport: "padel",
    category: "Masculino",
    level: "Medio",
    date: "2026-11-02",
    start: "17:10",
    end: "18:00",
    durationMinutes: 50,
    court: "Pista 3",
    monitorId: "emp10",
    capacity: 4,
    price: 10,
    ...overrides,
  };
}

function reservation(
  id: string,
  ownerId: string,
  overrides: Partial<SportsReservation> = {}
): SportsReservation {
  return {
    id,
    ownerId,
    serviceType: "group_class",
    sport: "padel",
    title: "Pádel · Masculino · Medio",
    date: "2026-11-02",
    start: "17:10",
    end: "18:00",
    durationMinutes: 50,
    sessionId: "session-1",
    paymentStatus: "paid",
    createdAt: "2026-11-01T10:00:00.000Z",
    ...overrides,
  };
}

describe("monitor sports classes", () => {
  it("deduplica participantes y excluye entrenamientos personales", () => {
    const reservations = [
      reservation("r1", "c2"),
      reservation("r2", "c2"),
      reservation("r3", "c3"),
      reservation("r4", "c4", {
        serviceType: "personal_training",
        sessionId: undefined,
      }),
    ];

    expect(getSessionReservations("session-1", reservations)).toHaveLength(2);
  });

  it("calcula ocupación con aforo, sin límite y pendiente", () => {
    const known = getSessionOccupancy(
      session({ capacity: 4 }),
      [reservation("r1", "c2"), reservation("r2", "c3")]
    );
    expect(known.booked).toBe(2);
    expect(known.remaining).toBe(2);
    expect(known.isFull).toBe(false);
    expect(known.hasAvailablePlaces).toBe(true);

    const unlimited = getSessionOccupancy(
      session({ capacity: null }),
      [reservation("r1", "c2")]
    );
    expect(unlimited.unlimited).toBe(true);
    expect(unlimited.hasAvailablePlaces).toBe(true);
    expect(unlimited.needsAttention).toBe(false);

    const pending = getSessionOccupancy(
      session({ capacity: undefined }),
      [reservation("r1", "c2")]
    );
    expect(pending.capacityPending).toBe(true);
    expect(pending.remaining).toBeNull();
    expect(pending.needsAttention).toBe(true);
    expect(pending.attentionReasons).toContain("Aforo por configurar");
  });

  it("marca clases completas y clases sin pista", () => {
    const full = getSessionOccupancy(session(), [
      reservation("r1", "c2"),
      reservation("r2", "c3"),
      reservation("r3", "c4"),
      reservation("r4", "c5"),
    ]);
    expect(full.isFull).toBe(true);
    expect(full.hasAvailablePlaces).toBe(false);

    const missingCourt = getSessionOccupancy(session({ court: "Por asignar" }), []);
    expect(missingCourt.needsAttention).toBe(true);
    expect(missingCourt.attentionReasons).toContain("Pista por asignar");
  });

  it("resume clases, reservas únicas y atenciones de la semana", () => {
    const sessions = [
      session({ id: "s1", date: "2026-11-02" }),
      session({ id: "s2", date: "2026-11-03", court: "Por asignar" }),
    ];
    const reservations = [
      reservation("r1", "c2", { sessionId: "s1" }),
      reservation("r2", "c2", { sessionId: "s1" }),
      reservation("r3", "c3", { sessionId: "s2" }),
      reservation("r4", "c4", {
        sessionId: "s1",
        serviceType: "personal_training",
      }),
    ];

    const summary = getSportsWeekSummary(sessions, reservations);
    expect(summary.classCount).toBe(2);
    expect(summary.confirmedReservations).toBe(2);
    expect(summary.attentionCount).toBe(1);
  });

  it("elige hoy si tiene clase, o el siguiente día con actividad", () => {
    const week = ["2026-11-02", "2026-11-03", "2026-11-04"];
    const sessions = [session({ id: "s1", date: "2026-11-03" })];

    expect(getDefaultSelectedDate(week, sessions, "2026-11-02")).toBe("2026-11-03");
    expect(getDefaultSelectedDate(week, sessions, "2026-11-04")).toBe("2026-11-04");
    expect(getDefaultSelectedDate(week, sessions, "2026-11-06")).toBe("2026-11-03");
  });
});
