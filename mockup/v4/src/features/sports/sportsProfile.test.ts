import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  adjustPlayerSportLevel,
  applyQuestionnaireResult,
  getSportsProfile,
  resetSportsProfiles,
  updateSportsProfile,
} from "./sportsProfile";

describe("perfil deportivo del cliente", () => {
  beforeEach(() => resetSportsProfiles());
  afterEach(() => resetSportsProfiles());

  it("carga perfiles semilla diferenciados por cliente y deporte", () => {
    const c1Padel = getSportsProfile("c1", "padel");
    const c3Padel = getSportsProfile("c3", "padel");
    expect(c1Padel.questionnaireDone).toBe(true);
    expect(c1Padel.rating).toBe(2.2);
    expect(c3Padel.rating).toBeGreaterThan(c1Padel.rating);
    expect(getSportsProfile("c1", "tennis").rating).not.toBe(c1Padel.rating);
  });

  it("devuelve un perfil sin nivel para clientes nuevos", () => {
    const unknown = getSportsProfile("nuevo-cliente", "padel");
    expect(unknown.questionnaireDone).toBe(false);
    expect(unknown.rating).toBe(0);
  });

  it("actualiza el nivel y guarda historial al hacer el cuestionario", () => {
    const result = applyQuestionnaireResult("nuevo-cliente", "padel", 2.35);
    expect(result.questionnaireDone).toBe(true);
    expect(result.rating).toBe(2.35);
    expect(result.history[0]).toMatchObject({
      kind: "questionnaire",
      rating: 2.35,
    });
    expect(result.history[0]?.note).toContain("cuestionario");
    expect(getSportsProfile("nuevo-cliente", "padel").rating).toBe(2.35);
  });

  it("permite actualizar campos parciales del perfil", () => {
    const updated = updateSportsProfile("c1", "padel", {
      rating: 2.6,
      questionnaireDone: true,
    });
    expect(updated.rating).toBe(2.6);
    expect(getSportsProfile("c1", "padel").rating).toBe(2.6);
  });

  it("el entrenador sube y baja el nivel en décimas registrando autor y sesión", () => {
    const up = adjustPlayerSportLevel({
      clientId: "c1",
      sport: "padel",
      delta: 0.1,
      coachId: "emp10",
      coachName: "Álvaro Gil",
      sessionId: "padel-session-1",
      sessionLabel: "Femenino · Iniciación · 22 dic 08:00",
    });
    expect(up.ok).toBe(true);
    if (!up.ok) return;
    expect(up.profile.rating).toBe(2.3);
    expect(up.delta).toBe(0.1);
    const last = up.profile.history[up.profile.history.length - 1];
    expect(last).toMatchObject({
      kind: "coach_adjustment",
      delta: 0.1,
      rating: 2.3,
      coachId: "emp10",
      coachName: "Álvaro Gil",
      sessionId: "padel-session-1",
      sessionLabel: "Femenino · Iniciación · 22 dic 08:00",
      note: "Subida de nivel",
    });

    const down = adjustPlayerSportLevel({
      clientId: "c1",
      sport: "padel",
      delta: -0.1,
      coachId: "emp10",
      coachName: "Álvaro Gil",
    });
    expect(down.ok).toBe(true);
    if (!down.ok) return;
    expect(down.profile.rating).toBe(2.2);
    expect(down.profile.history[down.profile.history.length - 1]).toMatchObject({
      note: "Bajada de nivel",
      delta: -0.1,
    });
  });

  it("valida pasos de 0,1 y límites 0 y 7", () => {
    const badStep = adjustPlayerSportLevel({
      clientId: "c1",
      sport: "padel",
      delta: 0.05,
      coachId: "emp10",
      coachName: "Álvaro Gil",
    });
    expect(badStep.ok).toBe(false);

    updateSportsProfile("c1", "padel", { rating: 0, questionnaireDone: true });
    const min = adjustPlayerSportLevel({
      clientId: "c1",
      sport: "padel",
      delta: -0.1,
      coachId: "emp10",
      coachName: "Álvaro Gil",
    });
    expect(min.ok).toBe(false);

    updateSportsProfile("c1", "padel", { rating: 7, questionnaireDone: true });
    const max = adjustPlayerSportLevel({
      clientId: "c1",
      sport: "padel",
      delta: 0.1,
      coachId: "emp10",
      coachName: "Álvaro Gil",
    });
    expect(max.ok).toBe(false);
  });
});
