import { describe, expect, it } from "vitest";
import {
  cancelAdminSportSession,
  getAdminActivities,
  getAdminSportSessionById,
  getSportSessionEditTargets,
  saveAdminSportSession,
  saveAdminSportSessionSeries,
  saveAdminSportSessions,
  type SportSessionInput,
} from "./adminSportsStore";

describe("admin sports store", () => {
  it("crea una sesión y permite cancelarla conservándola", () => {
    const session = saveAdminSportSession({
      sport: "padel",
      category: "Femenino",
      level: "Iniciación",
      date: "2099-02-02",
      start: "10:00",
      end: "10:50",
      durationMinutes: 50,
      monitorId: "emp2",
      court: "Pádel 1",
      capacity: 4,
    });

    expect(getAdminSportSessionById(session.id)?.date).toBe("2099-02-02");
    cancelAdminSportSession(session.id);
    expect(getAdminSportSessionById(session.id)?.cancelled).toBe(true);
  });

  it("expone las actividades deportivas configuradas", () => {
    const activities = getAdminActivities();
    expect(activities.length).toBeGreaterThan(0);
    expect(activities.some((activity) => activity.sport === "padel")).toBe(true);
    expect(activities.some((activity) => activity.sport === "tennis")).toBe(true);
  });

  it("crea una serie de sesiones y permite editarla por alcance", () => {
    const seriesId = `test-sport-series-${Date.now()}`;
    const base: Omit<SportSessionInput, "date"> = {
      sport: "padel",
      category: "Femenino",
      level: "Iniciación",
      start: "12:00",
      end: "12:50",
      durationMinutes: 50,
      monitorId: "emp2",
      court: "Pádel 1",
      capacity: 4,
      seriesId,
    };
    const created = saveAdminSportSessions([
      { ...base, date: "2099-03-02" },
      { ...base, date: "2099-03-09" },
      { ...base, date: "2099-03-16" },
    ]);
    expect(created).toHaveLength(3);
    expect(getSportSessionEditTargets(created[1], "series")).toHaveLength(3);
    expect(getSportSessionEditTargets(created[1], "following")).toHaveLength(2);

    const updatedCount = saveAdminSportSessionSeries(
      {
        sport: "padel",
        category: "Femenino",
        level: "Iniciación",
        date: created[1].date,
        start: "13:00",
        end: "13:50",
        durationMinutes: 50,
        monitorId: "emp2",
        court: "Pádel 2",
        capacity: 4,
      },
      created[1].id,
      "following"
    );
    expect(updatedCount).toBe(2);
    expect(getAdminSportSessionById(created[0].id)?.court).toBe("Pádel 1");
    expect(getAdminSportSessionById(created[1].id)?.court).toBe("Pádel 2");
    expect(getAdminSportSessionById(created[2].id)?.start).toBe("13:00");
  });
});
