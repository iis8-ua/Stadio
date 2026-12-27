import { describe, expect, it } from "vitest";
import {
  buildSportsRecommendations,
  getDemandBreakdown,
  getPeriodMetrics,
  getSportsPeriodRange,
} from "./sportsMonitorAnalysis";
import { getSessionReservations } from "./sportsMonitorData";
import { SPORTS_CLASS_TEMPLATES } from "./sportsConfig";
import type { SportSession, SportsReservation } from "../../types";

function session(overrides: Partial<SportSession> = {}): SportSession {
  return {
    id: "s1",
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
    sessionId: "s1",
    paymentStatus: "paid",
    createdAt: "2026-11-01T10:00:00.000Z",
    ...overrides,
  };
}

describe("sports monitor analysis", () => {
  it("genera periodos y comparaciones de igual duración", () => {
    const now = new Date("2026-11-02T12:00:00");
    const current = getSportsPeriodRange("current", now);
    expect(current.weeks).toHaveLength(1);
    expect(current.comparisonWeeks).toHaveLength(1);
    expect(current.weeks[0].getTime()).toBeGreaterThan(current.comparisonWeeks[0].getTime());

    const fourWeeks = getSportsPeriodRange("4w", now);
    expect(fourWeeks.weeks).toHaveLength(4);
    expect(fourWeeks.comparisonWeeks).toHaveLength(4);
    expect(fourWeeks.comparisonWeeks[3].getTime()).toBeLessThan(fourWeeks.weeks[0].getTime());
  });

  it("no calcula ocupación cuando no hay capacidad máxima", () => {
    const sessions = [
      session({ id: "s1", capacity: null }),
      session({
        id: "s2",
        sport: "tennis",
        date: "2026-11-03",
        court: "Por asignar",
        capacity: undefined,
      }),
    ];
    const reservations = [
      reservation("r1", "c2", { sessionId: "s1" }),
      reservation("r2", "c3", { sessionId: "s1" }),
      reservation("r3", "c4", { sessionId: "s2", sport: "tennis" }),
    ];
    const metrics = getPeriodMetrics(sessions, reservations, []);

    expect(metrics.occupancyPct).toBeNull();
    expect(metrics.capacityKnownClassCount).toBe(0);
    expect(metrics.attentionClassCount).toBe(1);
    expect(metrics.attentionItems[0].type).toBe("configuration");
    expect(metrics.attentionItems[0].detail).toContain("Pista por asignar");
    expect(metrics.attentionItems[0].detail).toContain("Aforo por configurar");
  });

  it("calcula ocupación solo con aforo conocido y detecta completas y baja ocupación", () => {
    const sessions = [
      session({ id: "s1", capacity: 4 }),
      session({ id: "s2", capacity: 4 }),
    ];
    const reservations = [
      reservation("r1", "c2", { sessionId: "s1" }),
      reservation("r2", "c3", { sessionId: "s1" }),
      reservation("r3", "c4", { sessionId: "s1" }),
      reservation("r4", "c5", { sessionId: "s1" }),
      reservation("r5", "c6", { sessionId: "s2" }),
    ];
    const metrics = getPeriodMetrics(sessions, reservations, []);

    expect(metrics.occupancyPct).toBe(63);
    expect(metrics.knownCapacitySeats).toBe(8);
    expect(metrics.bookedKnownCapacity).toBe(5);
    expect(metrics.fullClassCount).toBe(1);
    expect(metrics.availableClassCount).toBe(1);
    expect(metrics.lowOccupancyClassCount).toBe(1);
  });

  it("deduplica reservas y compara periodos equivalentes", () => {
    const sessions = [session({ id: "s1" })];
    const reservations = [
      reservation("r1", "c2", { sessionId: "s1" }),
      reservation("r2", "c2", { sessionId: "s1" }),
      reservation("r3", "c3", { sessionId: "s1" }),
    ];
    expect(getSessionReservations("s1", reservations)).toHaveLength(2);

    const metrics = getPeriodMetrics(sessions, reservations, [
      reservation("r4", "c4", { sessionId: "comparison" }),
      reservation("r5", "c5", { sessionId: "comparison-2" }),
    ]);
    expect(metrics.reservationCount).toBe(2);
    expect(metrics.comparison.hasData).toBe(true);
    expect(metrics.comparison.deltaPct).toBe(0);
  });

  it("calcula la demanda por día, franja y nivel", () => {
    const sessions = [
      session({ id: "s1", date: "2026-11-02", start: "17:10", level: "Medio" }),
      session({ id: "s2", date: "2026-11-06", start: "09:00", sport: "tennis", level: "Por confirmar" }),
    ];
    const reservations = [
      reservation("r1", "c2", { sessionId: "s1" }),
      reservation("r2", "c3", { sessionId: "s1" }),
      reservation("r3", "c4", { sessionId: "s2", sport: "tennis" }),
    ];
    const breakdown = getDemandBreakdown(sessions, reservations);

    expect(breakdown.byDay.find((item) => item.label === "Lunes")?.count).toBe(2);
    expect(breakdown.byTime.find((item) => item.label === "17–21")?.count).toBe(2);
    expect(breakdown.byLevel).toHaveLength(2);
    expect(breakdown.peakDayTime?.label).toBe("Lunes · 17–21");
    expect(breakdown.peakDayTime?.count).toBe(2);
  });

  it("configura 4 plazas para pádel y 6 para tenis", () => {
    expect(
      SPORTS_CLASS_TEMPLATES.filter((template) => template.sport === "padel").every(
        (template) => template.capacity === 4
      )
    ).toBe(true);
    expect(
      SPORTS_CLASS_TEMPLATES.filter((template) => template.sport === "tennis").every(
        (template) => template.capacity === 6
      )
    ).toBe(true);
  });

  it("prioriza recomendaciones de configuración cuando faltan datos", () => {
    const sessions = [session({ id: "s1", capacity: undefined, court: "Por asignar" })];
    const metrics = getPeriodMetrics(sessions, [reservation("r1", "c2")], []);
    const recommendations = buildSportsRecommendations(metrics, {
      total: 1,
      byDay: [],
      byTime: [],
      byLevel: [],
      peakDayTime: null,
    });

    expect(recommendations[0].id).toBe("configuration");
    expect(recommendations[0].why).toContain("aforo");
    expect(recommendations[0].tone).toBe("warning");
  });
});
