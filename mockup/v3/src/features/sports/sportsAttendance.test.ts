import { describe, expect, it } from "vitest";
import {
  applyAttendanceRecord,
  getAttendanceSummary,
  isAttendanceOpen,
  validateAttendanceChange,
  validateAttendanceSession,
} from "./sportsAttendance";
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
    capacity: null,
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

describe("sports attendance", () => {
  it("solo permite pasar lista cuando la clase ha comenzado", () => {
    expect(isAttendanceOpen(session(), new Date("2026-11-02T17:00:00"))).toBe(false);
    expect(isAttendanceOpen(session(), new Date("2026-11-02T17:10:00"))).toBe(true);
    expect(
      isAttendanceOpen(session({ date: "2026-11-03" }), new Date("2026-11-02T18:00:00"))
    ).toBe(false);
  });

  it("impide que un monitor gestione una clase ajena", () => {
    const now = new Date("2026-11-02T18:00:00");
    expect(validateAttendanceSession(session(), "emp10", now).ok).toBe(true);
    const result = validateAttendanceSession(session(), "emp2", now);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.message).toContain("asignada");
  });

  it("valida que la reserva pertenezca a la clase y a un participante activo", () => {
    const current = reservation("r1", "c2");
    const participants = [current];
    expect(
      validateAttendanceChange(
        session(),
        current,
        participants,
        "emp10",
        "attended",
        new Date("2026-11-02T18:00:00")
      ).ok
    ).toBe(true);

    const foreign = reservation("r2", "c3", { sessionId: "other-session" });
    expect(
      validateAttendanceChange(
        session(),
        foreign,
        [foreign],
        "emp10",
        "absent",
        new Date("2026-11-02T18:00:00")
      ).ok
    ).toBe(false);

    expect(
      validateAttendanceChange(
        session(),
        current,
        [],
        "emp10",
        "absent",
        new Date("2026-11-02T18:00:00")
      ).ok
    ).toBe(false);

    expect(
      validateAttendanceChange(
        session(),
        current,
        [current],
        "emp10",
        "attended",
        new Date("2026-11-02T17:00:00")
      ).ok
    ).toBe(false);

    const personalTraining = reservation("r3", "c5", {
      serviceType: "personal_training",
      sessionId: undefined,
    });
    expect(
      validateAttendanceChange(
        session(),
        personalTraining,
        [personalTraining],
        "emp10",
        "attended",
        new Date("2026-11-02T18:00:00")
      ).ok
    ).toBe(false);
  });

  it("resume inscritos, asistentes, ausentes y pendientes", () => {
    const participants = [
      reservation("r1", "c2"),
      reservation("r2", "c3"),
      reservation("r3", "c4"),
    ];
    const records = [
      {
        sessionId: "session-1",
        reservationId: "r1",
        ownerId: "c2",
        status: "attended" as const,
        updatedAt: "2026-11-02T18:00:00.000Z",
      },
      {
        sessionId: "session-1",
        reservationId: "r2",
        ownerId: "c3",
        status: "absent" as const,
        updatedAt: "2026-11-02T18:00:00.000Z",
      },
    ];

    expect(getAttendanceSummary("session-1", participants, records)).toEqual({
      total: 3,
      attended: 1,
      absent: 1,
      pending: 1,
    });
  });

  it("corrige un registro sin duplicarlo y permite volver a pendiente", () => {
    const participant = reservation("r1", "c2");
    const initial = applyAttendanceRecord(
      [],
      "session-1",
      participant,
      "attended",
      new Date("2026-11-02T18:00:00")
    );
    expect(initial).toHaveLength(1);

    const corrected = applyAttendanceRecord(
      initial,
      "session-1",
      participant,
      "absent",
      new Date("2026-11-02T18:01:00")
    );
    expect(corrected).toHaveLength(1);
    expect(corrected[0].status).toBe("absent");

    const pending = applyAttendanceRecord(
      corrected,
      "session-1",
      participant,
      "pending",
      new Date("2026-11-02T18:02:00")
    );
    expect(pending).toHaveLength(0);
  });
});
