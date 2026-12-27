import { describe, expect, it } from "vitest";
import {
  buildDashboardSessions,
  getDashboardAttentionItems,
  getDashboardWeekSummary,
  getNextSession,
  getTodayReservationCount,
  getTodaySessions,
} from "./sportsDashboard";
import type { SportSession, SportsReservation } from "../../types";
import type { SportsAttendanceRecord } from "./sportsAttendance";

function session(overrides: Partial<SportSession> = {}): SportSession {
  return {
    id: "s1",
    templateId: "t1",
    sport: "padel",
    category: "Masculino",
    level: "Medio",
    date: "2026-11-02",
    start: "10:00",
    end: "10:50",
    durationMinutes: 50,
    court: "Pista 3",
    monitorId: "emp10",
    capacity: 4,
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
    start: "10:00",
    end: "10:50",
    durationMinutes: 50,
    sessionId: "s1",
    paymentStatus: "paid",
    createdAt: "2026-11-01T10:00:00.000Z",
    ...overrides,
  };
}

function attendance(
  sessionId: string,
  reservationId: string,
  status: "attended" | "absent"
): SportsAttendanceRecord {
  return {
    sessionId,
    reservationId,
    ownerId: "c2",
    status,
    updatedAt: "2026-11-02T11:00:00.000Z",
  };
}

describe("sports monitor dashboard", () => {
  it("calcula clases y reservas de hoy sin duplicar ni contar entrenamientos personales", () => {
    const sessions = [
      session({ id: "s1", start: "10:00", end: "10:50" }),
      session({ id: "s2", sport: "tennis", start: "17:00", end: "18:00", capacity: 6 }),
    ];
    const reservations = [
      reservation("r1", "c2", { sessionId: "s1" }),
      reservation("r2", "c2", { sessionId: "s1" }),
      reservation("r3", "c3", { sessionId: "s2", sport: "tennis" }),
      reservation("r4", "c4", {
        serviceType: "personal_training",
        sessionId: undefined,
      }),
    ];
    const now = new Date("2026-11-02T12:00:00");
    const info = buildDashboardSessions(sessions, reservations, [], now);
    const today = getTodaySessions(info, "2026-11-02");

    expect(today).toHaveLength(2);
    expect(getTodayReservationCount(today, reservations)).toBe(2);
  });

  it("elige la próxima clase pendiente y descarta las finalizadas", () => {
    const sessions = [
      session({ id: "s1", start: "10:00", end: "10:50" }),
      session({ id: "s2", start: "17:00", end: "17:50" }),
    ];
    const info = buildDashboardSessions(
      sessions,
      [],
      [],
      new Date("2026-11-02T12:00:00")
    );

    expect(getNextSession(info, new Date("2026-11-02T12:00:00"))?.session.id).toBe("s2");
    expect(getNextSession(info, new Date("2026-11-02T18:00:00"))).toBeNull();
  });

  it("detecta pistas pendientes y asistencias pendientes solo en clases iniciadas", () => {
    const sessions = [
      session({ id: "future-court", start: "17:00", end: "17:50", court: "Por asignar" }),
      session({ id: "past-court", start: "08:00", end: "08:50", court: "Por asignar" }),
      session({ id: "pending", start: "09:00", end: "09:50" }),
    ];
    const reservations = [
      reservation("r-pending-1", "c2", { sessionId: "pending" }),
      reservation("r-pending-2", "c3", { sessionId: "pending" }),
    ];
    const now = new Date("2026-11-02T12:00:00");
    const info = buildDashboardSessions(sessions, reservations, [
      attendance("pending", "r-pending-1", "attended"),
    ], now);
    const attention = getDashboardAttentionItems(info, now);

    expect(attention.find((item) => item.id === "court-future-court")).toBeDefined();
    expect(attention.find((item) => item.id === "court-past-court")).toBeUndefined();
    expect(attention.find((item) => item.id === "attendance-pending")?.detail).toContain("1");
  });

  it("calcula el resumen semanal y excluye pendientes del porcentaje", () => {
    const sessions = [
      session({ id: "s1", start: "10:00", end: "10:50" }),
      session({ id: "s2", start: "17:00", end: "17:50" }),
    ];
    const reservations = [
      reservation("r1", "c2", { sessionId: "s1" }),
      reservation("r2", "c3", { sessionId: "s1" }),
      reservation("r3", "c4", { sessionId: "s2" }),
      reservation("r4", "c5", { sessionId: "s2" }),
    ];
    const records = [
      attendance("s1", "r1", "attended"),
      attendance("s1", "r2", "absent"),
    ];
    const now = new Date("2026-11-02T12:00:00");
    const info = buildDashboardSessions(sessions, reservations, records, now);
    const summary = getDashboardWeekSummary(info, reservations, records, now);

    expect(summary.classesTaught).toBe(1);
    expect(summary.confirmedReservations).toBe(4);
    expect(summary.attendanceRegistered).toBe(2);
    expect(summary.attendancePct).toBe(50);
  });

  it("devuelve estados vacíos sin datos", () => {
    const info = buildDashboardSessions([], [], [], new Date("2026-11-02T12:00:00"));
    expect(getTodaySessions(info, "2026-11-02")).toEqual([]);
    expect(getNextSession(info, new Date("2026-11-02T12:00:00"))).toBeNull();
    expect(getDashboardAttentionItems(info, new Date())).toEqual([]);
    const summary = getDashboardWeekSummary(info, [], [], new Date("2026-11-02T12:00:00"));
    expect(summary.classesTaught).toBe(0);
    expect(summary.attendanceRegistered).toBe(0);
    expect(summary.attendancePct).toBeNull();
  });
});
