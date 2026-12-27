import { describe, expect, it } from "vitest";
import { getAllFinishedTrainings } from "../training/trainingHistory";
import { getClientProfile } from "../profile/clientProfile";
import { getMeasurements } from "../measurements/measurements";
import {
  classifyProgression,
  getClientAIAnalysis,
  getPeriodComparison,
  getReportPeriodRanges,
  percentageChange,
  type MetricChange,
} from "./clientAnalysis";

function metric(first: number, last: number, previous = first): MetricChange {
  const delta = last - first;
  return {
    first,
    last,
    previous,
    delta,
    deltaPct: percentageChange(first, last),
    recordCount: 2,
  };
}

function metrics(
  weightFirst: number,
  weightLast: number,
  repsFirst: number,
  repsLast: number,
  volumeFirst: number,
  volumeLast: number
): Record<"weight" | "reps" | "volume" | "estimated1RM", MetricChange> {
  return {
    weight: metric(weightFirst, weightLast),
    reps: metric(repsFirst, repsLast),
    volume: metric(volumeFirst, volumeLast),
    estimated1RM: metric(weightFirst, weightLast),
  };
}

describe("client analysis calculations", () => {
  it("calcula la variación porcentual solo con una base válida", () => {
    expect(percentageChange(80, 90)).toBeCloseTo(12.5);
    expect(percentageChange(10, 0)).toBeCloseTo(-100);
    expect(percentageChange(0, 10)).toBeNull();
    expect(percentageChange(null, 10)).toBeNull();
    expect(percentageChange(10, null)).toBeNull();
  });

  it("clasifica datos insuficientes, progreso, progreso limitado y estancamiento", () => {
    expect(
      classifyProgression(2, 2, metrics(80, 84, 8, 8, 640, 700))
    ).toBe("insufficient");
    expect(
      classifyProgression(4, 3, metrics(80, 84, 8, 9, 640, 700))
    ).toBe("progress");
    expect(
      classifyProgression(4, 3, metrics(80, 81, 8, 8, 640, 640))
    ).toBe("limited");
    expect(
      classifyProgression(4, 3, metrics(80, 80, 8, 8, 640, 640))
    ).toBe("stagnation");
    expect(
      classifyProgression(3, 2, metrics(80, 80, 8, 8, 640, 640))
    ).toBe("stable");
  });

  it("genera periodos de comparación de igual duración y periodos anteriores", () => {
    const ranges = getReportPeriodRanges("3m", "", "");
    expect(ranges).not.toBeNull();
    if (!ranges) return;
    expect(ranges.periodA.days).toBe(ranges.periodB.days);
    expect(ranges.periodA.from > ranges.periodB.from).toBe(true);
    expect(ranges.periodB.to < ranges.periodA.from).toBe(true);
  });

  it("rechaza un periodo personalizado inválido", () => {
    expect(
      getReportPeriodRanges("custom", "2026-09-01", "2026-08-01")
    ).toBeNull();
  });

  it("compara sesiones reales y no inventa un número fijo de sesiones", () => {
    const ranges = getReportPeriodRanges("3m", "", "");
    expect(ranges).not.toBeNull();
    if (!ranges) return;

    const all = getAllFinishedTrainings();
    const actualA = all.filter(
      (workout) =>
        workout.date >= ranges.periodA.from &&
        workout.date <= ranges.periodA.to
    ).length;
    const actualB = all.filter(
      (workout) =>
        workout.date >= ranges.periodB.from &&
        workout.date <= ranges.periodB.to
    ).length;
    const comparison = getPeriodComparison(ranges, "Press banca");

    expect(comparison.rows[0].label).toBe("Sesiones");
    expect(Number(comparison.rows[0].a)).toBe(actualA);
    expect(Number(comparison.rows[0].b)).toBe(actualB);
    expect(comparison.rows).toHaveLength(4);
  });

  it("analiza cada ejercicio dentro de su rutina y no sugiere una carga inferior", () => {
    const analysis = getClientAIAnalysis(
      getClientProfile(),
      12,
      getMeasurements()
    );
    const press = analysis.progressions.find((item) => item.name === "Press banca");
    expect(press).toBeDefined();
    if (!press) return;

    expect(press.points.every((point) => point.routine === press.routine)).toBe(true);
    expect(press.metrics.weight.deltaPct).toBeGreaterThan(0);
    expect(press.suggestedLoad).not.toBeNull();
    expect(press.suggestedLoad ?? 0).toBeGreaterThanOrEqual(
      press.metrics.weight.last ?? 0
    );

    const deltas = ["Press banca", "Sentadilla", "Remo con barra", "Curl con barra"]
      .map((name) => analysis.progressions.find((item) => item.name === name))
      .filter((item): item is NonNullable<typeof item> => Boolean(item))
      .map((item) => item.metrics.weight.deltaPct)
      .filter((value): value is number => value !== null);
    expect(new Set(deltas.map((value) => value.toFixed(2))).size).toBeGreaterThan(1);
  });

  it("mantiene separadas las conclusiones y las evidencias del resumen", () => {
    const analysis = getClientAIAnalysis(
      getClientProfile(),
      12,
      getMeasurements()
    );
    expect(analysis.summary.greatestProgress.title.length).toBeGreaterThan(0);
    expect(analysis.summary.opportunity.title.length).toBeGreaterThan(0);
    expect(analysis.summary.nextStep.title.length).toBeGreaterThan(0);
    expect(analysis.summary.greatestProgress.evidence.length).toBeGreaterThan(0);
    expect(analysis.nextSession.suggestion.length).toBeGreaterThan(0);
  });
});
