import { describe, expect, it } from "vitest";
import type { OccupancyRecord } from "./occupancyData";
import {
  getAvailableOccupancyYears,
  getMonthlyOccupancy,
  occupancyPeopleForRecord,
} from "./occupancyAnalytics";

function record(
  id: string,
  date: string,
  time: string,
  zones: Record<string, number>
): OccupancyRecord {
  return {
    id,
    date,
    time,
    instructorId: "emp-test",
    instructorName: "Instructor de prueba",
    zones,
  };
}

const records: OccupancyRecord[] = [
  record("r1", "2026-10-20", "18:00", { cardio: 10, pesas: 20 }),
  record("r2", "2026-10-20", "19:00", { cardio: 14, pesas: 26 }),
  record("r3", "2026-11-03", "18:00", { cardio: 12 }),
  record("r4", "2025-11-03", "18:00", { cardio: 8, pesas: 12 }),
  record("r5", "fecha-invalida", "18:00", { cardio: 2 }),
];

describe("analítica mensual de ocupación", () => {
  it("agrupa por mes y calcula media, pico, mínimo y total", () => {
    const monthly = getMonthlyOccupancy(records, { year: 2026 });
    expect(monthly).toHaveLength(2);
    const october = monthly[0];
    expect(october.monthKey).toBe("2026-10");
    expect(october.recordCount).toBe(2);
    expect(october.totalPeople).toBe(70);
    expect(october.averagePeople).toBe(35);
    expect(october.peakPeople).toBe(40);
    expect(october.minPeople).toBe(30);
    expect(october.peakRecord?.date).toBe("2026-10-20");
    expect(october.peakRecord?.time).toBe("19:00");

    const november = monthly[1];
    expect(november.monthKey).toBe("2026-11");
    expect(november.recordCount).toBe(1);
    expect(november.averagePeople).toBe(12);
  });

  it("filtra por zona y omite los recuentos sin esa zona", () => {
    const monthly = getMonthlyOccupancy(records, { year: 2026, zoneId: "cardio" });
    expect(monthly[0].recordCount).toBe(2);
    expect(monthly[0].averagePeople).toBe(12);
    expect(monthly[0].peakPeople).toBe(14);
    expect(monthly[1].recordCount).toBe(1);
    expect(monthly[1].averagePeople).toBe(12);
    expect(occupancyPeopleForRecord(records[0], "pesas")).toBe(20);
    expect(occupancyPeopleForRecord(records[2], "pesas")).toBeNull();
  });

  it("lista años disponibles y devuelve vacío si no hay datos", () => {
    expect(getAvailableOccupancyYears(records)).toEqual([2026, 2025]);
    expect(getMonthlyOccupancy(records, { year: 2030 })).toEqual([]);
    expect(getMonthlyOccupancy([])).toEqual([]);
  });
});
