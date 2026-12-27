import { describe, expect, it } from "vitest";
import { findEmployeeById } from "../../data/employees";
import { getTrainerDashboardData } from "./trainerDashboardStats";

const trainer = findEmployeeById("emp3");
const END_OF_YEAR = new Date(2027, 0, 15, 12, 0, 0);

describe("dashboard del instructor de clases: filtros de gráficas", () => {
  it("calcula la base sin filtros y expone las clases disponibles", () => {
    const data = getTrainerDashboardData(trainer, END_OF_YEAR);
    expect(data.referenceMonthLabel).toContain("Diciembre");
    expect(data.referenceMonthLabel).toContain("2026");
    expect(data.availableClasses).toEqual(["Pilates", "Yoga"]);
    expect(data.referenceSessionCount).toBeGreaterThan(0);
    expect(data.previousSessionCount).toBeGreaterThan(0);
    expect(data.classOccupancy.map((item) => item.name).sort()).toEqual(["Pilates", "Yoga"]);
    expect(data.dailySeries).toHaveLength(31);
    expect(data.hourlySeries).toEqual([]);
    expect(data.dailySeries.reduce((sum, point) => sum + point.current, 0)).toBe(
      data.currentAttendance
    );
    expect(data.dailySeries.reduce((sum, point) => sum + point.previous, 0)).toBe(
      data.previousAttendance
    );
  });

  it("filtra por una clase concreta y recalcula totales y ocupación", () => {
    const base = getTrainerDashboardData(trainer, END_OF_YEAR);
    const yoga = getTrainerDashboardData(trainer, END_OF_YEAR, { className: "Yoga" });

    expect(yoga.availableClasses).toEqual(base.availableClasses);
    expect(yoga.classOccupancy).toHaveLength(1);
    expect(yoga.classOccupancy[0].name).toBe("Yoga");
    expect(yoga.referenceSessionCount).toBeGreaterThan(0);
    expect(yoga.referenceSessionCount).toBeLessThan(base.referenceSessionCount);
    expect(yoga.referenceHint).toContain("Yoga");
    expect(yoga.currentAttendance).toBeLessThan(base.currentAttendance);
    expect(yoga.dailySeries.reduce((sum, point) => sum + point.current, 0)).toBe(
      yoga.currentAttendance
    );
    expect(yoga.weeklySeries.reduce((sum, point) => sum + point.current, 0)).toBe(
      yoga.currentAttendance
    );
  });

  it("filtra por franja horaria usando la hora de inicio de cada sesión", () => {
    const pilates = getTrainerDashboardData(trainer, END_OF_YEAR, {
      fromTime: "16:00",
      toTime: "18:00",
    });
    expect(pilates.classOccupancy.map((item) => item.name)).toEqual(["Pilates"]);
    expect(pilates.referenceSessionCount).toBeGreaterThan(0);
    expect(pilates.referenceHint).toContain("16:00–18:00");

    const yoga = getTrainerDashboardData(trainer, END_OF_YEAR, {
      fromTime: "19:00",
      toTime: "21:00",
    });
    expect(yoga.classOccupancy.map((item) => item.name)).toEqual(["Yoga"]);
    expect(yoga.referenceSessionCount).toBeGreaterThan(0);

    const none = getTrainerDashboardData(trainer, END_OF_YEAR, {
      fromTime: "21:30",
      toTime: "22:30",
    });
    expect(none.referenceSessionCount).toBe(0);
    expect(none.previousSessionCount).toBe(0);
    expect(none.currentAttendance).toBe(0);
    expect(none.occupancyPct).toBeNull();
    expect(none.classOccupancy).toEqual([]);
  });

  it("al elegir un día muestra la serie por horas y compara con el mismo día semanal anterior", () => {
    const day = getTrainerDashboardData(trainer, END_OF_YEAR, {
      date: "2026-12-07",
    });

    expect(day.referenceSessionCount).toBe(1);
    expect(day.previousSessionCount).toBe(1);
    expect(day.referenceMonthLabel).toContain("7");
    expect(day.previousMonthLabel).toContain("30");
    expect(day.classOccupancy).toHaveLength(1);
    expect(day.classOccupancy[0].name).toBe("Yoga");
    expect(day.hourlySeries).toHaveLength(18);
    expect(day.hourlySeries.reduce((sum, point) => sum + point.current, 0)).toBe(
      day.currentAttendance
    );
    expect(day.hourlySeries.reduce((sum, point) => sum + point.previous, 0)).toBe(
      day.previousAttendance
    );
    expect(day.currentAttendance).toBeGreaterThan(0);
    expect(day.referenceHint).toContain("Día seleccionado");
    expect(day.comparisonHint).toContain("semana anterior");
    expect(day.dailySeries).toEqual([]);
    expect(day.weeklySeries).toEqual([]);
  });

  it("combina los filtros de día, clase y franja horaria", () => {
    const matching = getTrainerDashboardData(trainer, END_OF_YEAR, {
      date: "2026-12-07",
      fromTime: "19:00",
      toTime: "21:00",
    });
    expect(matching.referenceSessionCount).toBe(1);
    expect(matching.classOccupancy[0].name).toBe("Yoga");

    const otherClass = getTrainerDashboardData(trainer, END_OF_YEAR, {
      date: "2026-12-07",
      className: "Pilates",
    });
    expect(otherClass.referenceSessionCount).toBe(0);
    expect(otherClass.previousSessionCount).toBe(0);
    expect(otherClass.currentAttendance).toBe(0);
    expect(otherClass.classOccupancy).toEqual([]);
    expect(otherClass.availableClasses).toEqual(["Pilates", "Yoga"]);

    const otherTime = getTrainerDashboardData(trainer, END_OF_YEAR, {
      date: "2026-12-07",
      fromTime: "16:00",
      toTime: "18:00",
    });
    expect(otherTime.referenceSessionCount).toBe(0);
  });

  it("no devuelve sesiones si la franja horaria está invertida", () => {
    const inverted = getTrainerDashboardData(trainer, END_OF_YEAR, {
      fromTime: "21:00",
      toTime: "18:00",
    });
    expect(inverted.referenceSessionCount).toBe(0);
    expect(inverted.previousSessionCount).toBe(0);
    expect(inverted.currentAttendance).toBe(0);
    expect(inverted.classOccupancy).toEqual([]);
    expect(inverted.referenceHint).toContain("21:00–18:00");
  });

  it("mantiene el listado de clases de hoy sin aplicar los filtros de análisis", () => {
    const now = new Date(2026, 8, 7, 18, 0, 0);
    const base = getTrainerDashboardData(trainer, now);
    expect(base.todayClasses.some((session) => session.name === "Yoga")).toBe(true);
    expect(base.todayCount).toBeGreaterThan(0);

    const filtered = getTrainerDashboardData(trainer, now, {
      className: "Pilates",
      date: "2026-12-07",
    });
    expect(filtered.todayClasses).toEqual(base.todayClasses);
    expect(filtered.todayCount).toBe(base.todayCount);
  });
});
