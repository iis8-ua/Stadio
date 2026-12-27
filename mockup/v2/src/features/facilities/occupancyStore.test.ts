import { describe, expect, it } from "vitest";
import { totalPeople, type OccupancyRecord } from "./occupancyData";
import { getOccupancyState, upsertOccupancyRecord } from "./occupancyStore";

const record: OccupancyRecord = {
  id: "test-occupancy",
  date: "2099-01-01",
  time: "10:00",
  instructorId: "emp-test",
  instructorName: "Instructor de prueba",
  zones: { cardio: 4, fuerza: 2 },
};

describe("manual occupancy", () => {
  it("calcula el total de personas a partir de los recuentos manuales", () => {
    expect(totalPeople(record)).toBe(6);
  });

  it("crea y actualiza el recuento manual de una misma hora", () => {
    upsertOccupancyRecord(record);
    expect(getOccupancyState().some((item) => item.id === record.id)).toBe(true);

    const updated = { ...record, zones: { cardio: 1, fuerza: 3 } };
    upsertOccupancyRecord(updated);
    const stored = getOccupancyState().find((item) => item.id === record.id);
    expect(stored?.zones).toEqual({ cardio: 1, fuerza: 3 });
    expect(totalPeople(stored!)).toBe(4);
  });
});
