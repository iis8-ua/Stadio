import { describe, expect, it } from "vitest";
import type { SportSession } from "../../types";
import {
  getClientSexForRules,
  validateCategoryCompatibility,
} from "./sportsCategories";
import {
  createGroupClassReservation,
  relocateGroupClassReservation,
} from "./sportsReservations";

const NOW = new Date(2026, 5, 15, 10, 0, 0);

function session(overrides: Partial<SportSession> & { id: string }): SportSession {
  return {
    templateId: `template-${overrides.id}`,
    sport: "padel",
    category: "Femenino",
    level: "Iniciación",
    date: "2026-06-15",
    start: "12:00",
    end: "12:50",
    durationMinutes: 50,
    court: "Pádel 1",
    monitorId: "emp10",
    capacity: 4,
    price: 0,
    ...overrides,
  };
}

describe("compatibilidad de categoría por sexo", () => {
  it("valida Femenino, Masculino y categorías abiertas", () => {
    expect(validateCategoryCompatibility("Femenino", "Mujer").ok).toBe(true);
    expect(validateCategoryCompatibility("Femenino", "Hombre").ok).toBe(false);
    expect(validateCategoryCompatibility("Masculino", "Hombre").ok).toBe(true);
    expect(validateCategoryCompatibility("Masculino", "Mujer").ok).toBe(false);
    expect(validateCategoryCompatibility("Adultos", "Hombre").ok).toBe(true);
    expect(validateCategoryCompatibility("Adultos", "Mujer").ok).toBe(true);
    expect(validateCategoryCompatibility("Mixto", "Mujer").ok).toBe(true);
  });

  it("obtiene el sexo del perfil de los clientes reales", () => {
    expect(getClientSexForRules("c1")).toBe("Hombre");
    expect(getClientSexForRules("c2")).toBe("Mujer");
    expect(getClientSexForRules("cliente-inexistente")).toBeNull();
  });

  it("rechaza que un hombre reserve una clase femenina y viceversa", () => {
    const femaleClass = session({ id: "cat-female-booking" });
    const maleClass = session({ id: "cat-male-booking", category: "Masculino" });

    const manInFemale = createGroupClassReservation(femaleClass, "c1", NOW);
    expect(manInFemale.ok).toBe(false);
    if (!manInFemale.ok) expect(manInFemale.message).toContain("solo para mujeres");

    const womanInMale = createGroupClassReservation(maleClass, "c2", NOW);
    expect(womanInMale.ok).toBe(false);
    if (!womanInMale.ok) expect(womanInMale.message).toContain("solo para hombres");

    expect(createGroupClassReservation(femaleClass, "c2", NOW).ok).toBe(true);
    expect(createGroupClassReservation(maleClass, "c1", NOW).ok).toBe(true);
  });

  it("rechaza reubicar a un cliente en una clase de otra categoría", () => {
    const woman = "c2";
    const origin = session({ id: "cat-relocate-origin", start: "13:00", end: "13:50" });
    const created = createGroupClassReservation(origin, woman, NOW);
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    const incompatible = session({
      id: "cat-relocate-male",
      category: "Masculino",
      date: "2026-06-17",
    });
    const blocked = relocateGroupClassReservation({
      reservationId: created.reservation.id,
      fromSession: origin,
      toSession: incompatible,
      monitorId: "emp10",
      now: NOW,
    });
    expect(blocked.ok).toBe(false);
    if (!blocked.ok) expect(blocked.message).toContain("solo para hombres");

    const compatible = session({
      id: "cat-relocate-female",
      category: "Femenino",
      date: "2026-06-17",
    });
    const moved = relocateGroupClassReservation({
      reservationId: created.reservation.id,
      fromSession: origin,
      toSession: compatible,
      monitorId: "emp10",
      now: NOW,
    });
    expect(moved.ok).toBe(true);
  });
});
