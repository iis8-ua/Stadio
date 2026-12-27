import { describe, expect, it } from "vitest";
import {
  cancelAdminSportSession,
  getAdminActivities,
  getAdminSportSessionById,
  saveAdminSportSession,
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
});
