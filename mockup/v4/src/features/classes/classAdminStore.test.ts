import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { classSessions, classTypes, resolveGymClasses } from "../../data/classes";
import {
  resetClassAdminStore,
  updateClassSessions,
  updateClassTypes,
} from "./classAdminStore";
import type { ClassSession, ClassType } from "../../types";

describe("store compartido de clases", () => {
  beforeEach(() => resetClassAdminStore());
  afterEach(() => resetClassAdminStore());

  it("mantiene sincronizadas las clases con el resto de vistas", () => {
    const newType: ClassType = {
      id: "test-class",
      name: "Clase de prueba",
      description: "Prueba",
      defaultDuration: "35 min",
      defaultCapacity: 12,
      materials: [],
      active: true,
    };
    const newSession: ClassSession = {
      id: "test-class-2027-01-08",
      classTypeId: "test-class",
      date: "2027-01-08",
      time: "18:00",
      duration: "35 min",
      trainer: "Carlos",
      room: "Sala A",
      capacity: 12,
      materials: [],
      booked: 0,
    };

    updateClassTypes((current) => [...current, newType]);
    updateClassSessions((current) => [...current, newSession]);

    expect(classTypes.some((type) => type.id === "test-class")).toBe(true);
    expect(classSessions.some((session) => session.id === newSession.id)).toBe(true);
    expect(
      resolveGymClasses(classTypes, classSessions).find((item) => item.id === newSession.id)?.name
    ).toBe("Clase de prueba");
  });
});
