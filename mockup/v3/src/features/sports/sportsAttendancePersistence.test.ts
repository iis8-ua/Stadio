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

function session(): SportSession {
  return {
    id: "session-persistence",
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
  };
}

function reservation(): SportsReservation {
  return {
    id: "reservation-persistence",
    ownerId: "c2",
    serviceType: "group_class",
    sport: "padel",
    title: "Pádel · Masculino · Medio",
    date: "2026-11-02",
    start: "17:10",
    end: "18:00",
    durationMinutes: 50,
    sessionId: "session-persistence",
    paymentStatus: "paid",
    createdAt: "2026-11-01T10:00:00.000Z",
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
  stored.clear();
});

describe("sports attendance persistence", () => {
  it("mantiene la asistencia al volver a cargar el módulo", async () => {
    vi.stubGlobal("window", { localStorage: localStorageMock });
    vi.resetModules();
    const first = await import("./sportsAttendance");
    const result = first.setSportsAttendance({
      session: session(),
      reservation: reservation(),
      participants: [reservation()],
      monitorId: "emp10",
      status: "attended",
      now: new Date("2026-11-02T18:00:00"),
    });
    expect(result.ok).toBe(true);
    expect(stored.get("stadio.sportsAttendance.v1")).toContain("attended");

    vi.resetModules();
    const reloaded = await import("./sportsAttendance");
    expect(
      reloaded.getAttendanceStatus("session-persistence", "reservation-persistence")
    ).toBe("attended");
  });
});
