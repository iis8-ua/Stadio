import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { GymClass } from "../../types";
import {
  applyClassSessionOverrides,
  resetClassSessionOverrides,
  saveClassSessionOverride,
  getClassSessionOverrides,
} from "./classSessionOverrides";

const gymClass: GymClass = {
  id: "spinning-2026-10-05",
  name: "Spinning",
  day: "L",
  date: "2026-10-05",
  time: "18:30",
  duration: "45 min",
  trainer: "Carlos",
  room: "Sala A",
  capacity: 20,
  booked: 12,
  description: "Ciclismo indoor",
  materials: ["Bicicletas indoor"],
};

describe("edición de sesiones de clase", () => {
  beforeEach(() => resetClassSessionOverrides());
  afterEach(() => resetClassSessionOverrides());

  it("aplica los cambios guardados sin modificar el resto de datos", () => {
    saveClassSessionOverride(gymClass.id, {
      time: "19:00",
      duration: "60 min",
      room: "Sala B",
      capacity: 18,
      materials: ["Esterillas"],
    });

    expect(getClassSessionOverrides()[gymClass.id]).toBeDefined();
    const [updated] = applyClassSessionOverrides([gymClass]);
    expect(updated.time).toBe("19:00");
    expect(updated.duration).toBe("60 min");
    expect(updated.room).toBe("Sala B");
    expect(updated.capacity).toBe(18);
    expect(updated.materials).toEqual(["Esterillas"]);
    expect(updated.trainer).toBe("Carlos");
    expect(updated.booked).toBe(12);
  });
});
