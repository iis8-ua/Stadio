import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  createSportLevel,
  deleteSportLevel,
  getLevelForRating,
  getSportsLevels,
  resetSportLevels,
  resolveSportLevel,
  sportLevelUsage,
  updateSportLevel,
  validateControlledBooking,
  validateSportLevels,
} from "./sportsLevels";
import { getSportsProfile, resetSportsProfiles } from "./sportsProfile";

describe("niveles deportivos", () => {
  beforeEach(() => {
    resetSportLevels();
    resetSportsProfiles();
  });
  afterEach(() => {
    resetSportLevels();
    resetSportsProfiles();
  });

  it("carga la escala Playtomic 0–7 para pádel y tenis", () => {
    const padel = getSportsLevels("padel");
    const tennis = getSportsLevels("tennis");
    expect(padel).toHaveLength(7);
    expect(tennis).toHaveLength(7);
    expect(padel[0]).toMatchObject({ name: "Iniciación", minRating: 0 });
    expect(padel[padel.length - 1]).toMatchObject({
      name: "Competición",
      maxRating: 7,
    });
    expect(getLevelForRating("padel", 2.2)?.name).toBe("Intermedio de iniciación");
    expect(getLevelForRating("padel", 3.25)?.name).toBe("Intermedio");
    expect(getLevelForRating("padel", 6.1)?.name).toBe("Competición");
  });

  it("resuelve los niveles antiguos de las clases", () => {
    expect(resolveSportLevel("padel", "Medio")?.name).toBe("Intermedio");
    expect(resolveSportLevel("padel", "Avanzado")?.name).toBe("Intermedio avanzado");
    expect(resolveSportLevel("padel", "Iniciación")?.name).toBe("Iniciación");
    expect(resolveSportLevel("padel", "Por confirmar")).toBeUndefined();
  });

  it("valida rangos, solapes y nombres duplicados", () => {
    const levels = getSportsLevels("padel");
    expect(validateSportLevels(levels)).toBeNull();
    expect(
      validateSportLevels(
        levels.map((level) =>
          level.id === "padel-intermedio-alto" ? { ...level, name: "Intermedio" } : level
        )
      )
    ).toContain("mismo nombre");
    expect(
      validateSportLevels(
        levels.map((level) =>
          level.id === "padel-intermedio" ? { ...level, maxRating: 3.8 } : level
        )
      )
    ).toContain("se solapan");
  });

  it("crea, edita y elimina niveles personalizados", () => {
    const updated = updateSportLevel("padel", "padel-competicion", {
      name: "Competición",
      minRating: 6,
      maxRating: 7,
      color: "#111111",
      active: true,
    });
    expect(updated.ok).toBe(true);

    const created = createSportLevel("padel", {
      name: "Élite avanzada",
      minRating: 5.5,
      maxRating: 6,
      color: "#000000",
      active: true,
    });
    expect(created.ok).toBe(true);
    if (!created.ok || !created.level) return;

    expect(getSportsLevels("padel").some((level) => level.id === created.level!.id)).toBe(true);
    expect(
      createSportLevel("padel", {
        name: "élite avanzada",
        minRating: 6,
        maxRating: 6.5,
      }).ok
    ).toBe(false);

    expect(sportLevelUsage("padel", created.level)).toBe(0);
    expect(deleteSportLevel("padel", created.level.id).ok).toBe(true);
  });

  it("no permite eliminar un nivel en uso", () => {
    const intermedio = resolveSportLevel("padel", "Medio");
    expect(intermedio).toBeTruthy();
    if (!intermedio) return;
    expect(sportLevelUsage("padel", intermedio)).toBeGreaterThan(0);
    const result = deleteSportLevel("padel", intermedio.id);
    expect(result.ok).toBe(false);
  });

  it("aplica la reserva controlada: solo nivel menor o igual", () => {
    const lowPlayer = getSportsProfile("c4", "padel"); // 1.3
    const highPlayer = getSportsProfile("c3", "padel"); // 3.2
    const principiante = validateControlledBooking({
      sport: "padel",
      sessionLevel: "Principiante",
      profile: lowPlayer,
    });
    expect(principiante.ok).toBe(true);

    const blocked = validateControlledBooking({
      sport: "padel",
      sessionLevel: "Principiante",
      profile: highPlayer,
    });
    expect(blocked.ok).toBe(false);
    if (!blocked.ok) {
      expect(blocked.code).toBe("level_too_high");
      expect(blocked.message).toContain("supera");
    }

    const pending = validateControlledBooking({
      sport: "padel",
      sessionLevel: "Principiante",
      profile: { ...lowPlayer, questionnaireDone: false },
    });
    expect(pending.ok).toBe(false);
    if (!pending.ok) expect(pending.code).toBe("level_required");

    const open = validateControlledBooking({
      sport: "padel",
      sessionLevel: "Por confirmar",
      profile: highPlayer,
    });
    expect(open.ok).toBe(true);
  });
});
