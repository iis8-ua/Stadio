import { describe, expect, it } from "vitest";
import type { FacilityReservation } from "../../types";
import { getFacilityReservationStatus } from "./adminReservations";
import { cancelFacilityReservation, getFacilityReservations } from "./reservations";
import { getBookedCount, generateFacilitySlots } from "./availability";
import { getFacilityDefinition } from "./facilityConfig";

function reservation(overrides: Partial<FacilityReservation> = {}): FacilityReservation {
  return {
    id: "test-facility-reservation",
    ownerId: "c1",
    facilityType: "padel",
    resourceId: "padel-1",
    resourceName: "Pádel 1",
    date: "2099-01-01",
    start: "10:00",
    end: "11:00",
    durationMinutes: 60,
    paymentStatus: "paid",
    createdAt: "2099-01-01T00:00:00.000Z",
    ...overrides,
  };
}

describe("admin facility reservations", () => {
  it("distingue confirmada, finalizada y cancelada", () => {
    const now = new Date(2026, 10, 2, 12, 0, 0);
    expect(getFacilityReservationStatus(reservation(), now)).toBe("confirmed");
    expect(
      getFacilityReservationStatus(
        reservation({ date: "2026-11-01", start: "10:00", end: "11:00" }),
        now
      )
    ).toBe("finished");
    expect(getFacilityReservationStatus(reservation({ status: "cancelled" }), now)).toBe("cancelled");
  });

  it("una reserva cancelada no ocupa el recurso", () => {
    const definition = getFacilityDefinition("padel");
    const slot = generateFacilitySlots(definition)[0];
    const cancelled = reservation({
      date: "2099-01-01",
      start: slot.start,
      end: slot.end,
      status: "cancelled",
    });
    const confirmed = reservation({
      id: "test-facility-confirmed",
      date: "2099-01-01",
      start: slot.start,
      end: slot.end,
      status: "confirmed",
    });

    expect(getBookedCount(definition, "padel-1", "2099-01-01", slot, [cancelled])).toBe(0);
    expect(getBookedCount(definition, "padel-1", "2099-01-01", slot, [confirmed])).toBe(1);
  });

  it("conserva una cancelación en el histórico", () => {
    const target = getFacilityReservations()[0];
    expect(target).toBeDefined();
    cancelFacilityReservation(target.id);
    expect(getFacilityReservations().find((item) => item.id === target.id)?.status).toBe("cancelled");
  });
});
