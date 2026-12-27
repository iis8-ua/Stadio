import { afterEach, describe, expect, it, vi } from "vitest";
import type { SportSession, SportsReservation } from "../../types";

const stored = new Map<string, string>();
const localStorageMock = {
  getItem: (key: string) => stored.get(key) ?? null,
  setItem: (key: string, value: string) => {
    stored.set(key, value);
  },
  removeItem: (key: string) => {
    stored.delete(key);
  },
  clear: () => stored.clear(),
};

function session(sport: SportSession["sport"], id: string): SportSession {
  return {
    id,
    templateId: `template-${id}`,
    sport,
    category: sport === "padel" ? "Masculino" : "Adultos",
    level: "Iniciación",
    date: "2026-11-02",
    start: "17:00",
    end: "18:00",
    durationMinutes: 60,
    court: "Pista 1",
    monitorId: "emp10",
    capacity: 6,
  };
}

function reservation(
  sport: SportsReservation["sport"],
  ownerId: string,
  sessionId: string,
  id: string
): SportsReservation {
  return {
    id,
    ownerId,
    serviceType: "group_class",
    sport,
    title: sport === "padel" ? "Pádel" : "Tenis",
    date: "2026-11-02",
    start: "17:00",
    end: "18:00",
    durationMinutes: 60,
    sessionId,
    paymentStatus: "paid",
    createdAt: "2026-11-01T10:00:00.000Z",
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
  stored.clear();
});

describe("comportamiento común para pádel y tenis", () => {
  it("la asistencia y la ausencia en tenis y pádel modifican la misma nota", async () => {
    vi.stubGlobal("window", { localStorage: localStorageMock });
    vi.resetModules();
    const attendance = await import("./sportsAttendance");
    const behavior = await import("./clientBehavior");

    const tennisSession = session("tennis", "tennis-behavior-1");
    const tennisReservation = reservation(
      "tennis",
      "c4",
      tennisSession.id,
      "res-tennis-behavior-1"
    );
    const now = new Date("2026-11-02T17:30:00");

    expect(behavior.getBehaviorProfile("c4").score).toBe(5);

    expect(
      attendance.setSportsAttendance({
        session: tennisSession,
        reservation: tennisReservation,
        participants: [tennisReservation],
        monitorId: "emp10",
        status: "attended",
        now,
      }).ok
    ).toBe(true);
    expect(behavior.getBehaviorProfile("c4").score).toBe(5.5);

    expect(
      attendance.setSportsAttendance({
        session: tennisSession,
        reservation: tennisReservation,
        participants: [tennisReservation],
        monitorId: "emp10",
        status: "absent",
        now,
      }).ok
    ).toBe(true);
    expect(behavior.getBehaviorProfile("c4").score).toBe(4.5);

    const padelSession = session("padel", "padel-behavior-1");
    const padelReservation = reservation(
      "padel",
      "c4",
      padelSession.id,
      "res-padel-behavior-1"
    );
    expect(
      attendance.setSportsAttendance({
        session: padelSession,
        reservation: padelReservation,
        participants: [padelReservation],
        monitorId: "emp10",
        status: "attended",
        now,
      }).ok
    ).toBe(true);
    expect(behavior.getBehaviorProfile("c4").score).toBe(5);

    const history = behavior.getBehaviorProfile("c4").history;
    expect(history[history.length - 1].sessionLabel).toContain("Pádel");
    expect(history[0].sessionLabel).toContain("Tenis");
  });
});
