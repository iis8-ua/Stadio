import { describe, expect, it } from "vitest";
import {
  applyFacilityAssignments,
  getCurrentFacility,
  getFacilityOptions,
  validateFacilityAssignment,
} from "./sportsFacilityAssignments";
import type { FacilityReservation, SportSession } from "../../types";

function session(overrides: Partial<SportSession> = {}): SportSession {
  return {
    id: "s1",
    templateId: "t1",
    sport: "padel",
    category: "Masculino",
    level: "Medio",
    date: "2026-11-02",
    start: "18:30",
    end: "19:20",
    durationMinutes: 50,
    court: "Pista 3",
    monitorId: "emp10",
    capacity: 4,
    ...overrides,
  };
}

function facilityReservation(
  overrides: Partial<FacilityReservation> = {}
): FacilityReservation {
  return {
    id: "fr1",
    ownerId: "c2",
    facilityType: "padel",
    resourceId: "padel-3",
    resourceName: "Pádel 3",
    date: "2026-11-02",
    start: "18:00",
    end: "19:00",
    durationMinutes: 60,
    price: 12,
    paymentStatus: "paid",
    createdAt: "2026-11-01T10:00:00.000Z",
    ...overrides,
  };
}

const now = new Date("2026-11-02T12:00:00");

describe("sports facility assignments", () => {
  it("resuelve la instalación base y aplica cambios guardados", () => {
    const base = session();
    expect(getCurrentFacility(base)?.id).toBe("padel-3");

    const changed = applyFacilityAssignments([base], [
      {
        sessionId: base.id,
        facilityType: "padel",
        resourceId: "padel-4",
        resourceName: "Pádel 4",
        updatedAt: "2026-11-02T12:00:00.000Z",
      },
    ])[0];
    expect(changed.court).toBe("Pádel 4");
    expect(getCurrentFacility(changed)?.id).toBe("padel-4");
  });

  it("permite al monitor asignar una instalación compatible a su propia clase", () => {
    const own = session({
      id: "tennis-session",
      sport: "tennis",
      court: "Por asignar",
      start: "19:00",
      end: "20:00",
      monitorId: "emp10",
      capacity: 6,
    });
    const result = validateFacilityAssignment({
      session: own,
      resourceId: "tennis-1",
      allSessions: [own],
      facilityReservations: [],
      monitorId: "emp10",
      now,
    });
    expect(result.ok).toBe(true);
  });

  it("impide clases de otros monitores y clases finalizadas", () => {
    const own = session({ court: "Por asignar" });
    expect(
      validateFacilityAssignment({
        session: own,
        resourceId: "padel-1",
        allSessions: [own],
        facilityReservations: [],
        monitorId: "emp2",
        now,
      }).ok
    ).toBe(false);

    expect(
      validateFacilityAssignment({
        session: own,
        resourceId: "padel-1",
        allSessions: [own],
        facilityReservations: [],
        monitorId: "emp10",
        now: new Date("2026-11-02T20:00:00"),
      }).ok
    ).toBe(false);
  });

  it("impide instalaciones incompatibles y ocupadas por otra clase", () => {
    const own = session({ court: "Por asignar" });
    expect(
      validateFacilityAssignment({
        session: own,
        resourceId: "tennis-1",
        allSessions: [own],
        facilityReservations: [],
        monitorId: "emp10",
        now,
      }).ok
    ).toBe(false);

    const overlappingClass = session({
      id: "other",
      start: "19:00",
      end: "20:00",
      court: "Pista 3",
    });
    const result = validateFacilityAssignment({
      session: own,
      resourceId: "padel-3",
      allSessions: [own, overlappingClass],
      facilityReservations: [],
      monitorId: "emp10",
      now,
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.message).toContain("Ocupada por otra clase");
  });

  it("detecta solapamientos con reservas de instalación", () => {
    const own = session({ court: "Por asignar" });
    const result = validateFacilityAssignment({
      session: own,
      resourceId: "padel-3",
      allSessions: [own],
      facilityReservations: [facilityReservation()],
      monitorId: "emp10",
      now,
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.message).toContain("reserva");
  });

  it("marca la instalación actual y las ocupadas en el selector", () => {
    const own = session({ id: "current", court: "Pista 3" });
    const options = getFacilityOptions(
      own,
      [own],
      [facilityReservation({ resourceId: "padel-4", resourceName: "Pádel 4" })],
      []
    );

    expect(options.find((option) => option.resource.id === "padel-3")?.current).toBe(true);
    expect(options.find((option) => option.resource.id === "padel-4")?.available).toBe(false);
  });
});
