import { describe, expect, it } from "vitest";
import { getFacilitySpaces, updateFacilitySpaceStatus } from "./spacesStore";
import { addMaintenanceRecord, getMaintenanceRecords } from "./maintenanceStore";
import { getSlotAvailability } from "./availability";
import { getFacilityDefinition, getFacilityResource } from "./facilityConfig";

describe("facility spaces and maintenance", () => {
  it("incluye espacios centralizados y permite cambiar su estado", () => {
    const spaces = getFacilitySpaces();
    expect(spaces.length).toBeGreaterThan(0);
    expect(spaces.some((space) => space.category === "Piscina")).toBe(true);
    expect(spaces.some((space) => space.category === "Pista de pádel")).toBe(true);

    updateFacilitySpaceStatus("padel-1", "Mantenimiento");
    expect(getFacilitySpaces().find((space) => space.id === "padel-1")?.status).toBe("Mantenimiento");
  });

  it("un espacio fuera de servicio no ofrece disponibilidad para reservas", () => {
    updateFacilitySpaceStatus("padel-1", "Fuera de servicio");
    const definition = getFacilityDefinition("padel");
    const resource = getFacilityResource("padel", "padel-1");
    expect(resource).toBeDefined();
    const result = getSlotAvailability(
      definition,
      resource!,
      "2099-01-01",
      { start: "10:00", end: "11:00", durationMinutes: 60 },
      []
    );
    expect(result.status).toBe("unavailable");
    expect(result.reason).toBe("space");
  });

  it("registra mantenimientos asociados a recursos", () => {
    addMaintenanceRecord({
      id: "test-maintenance",
      resourceId: "padel-1",
      resourceName: "Pádel 1",
      resourceType: "Espacio",
      kind: "Correctivo",
      description: "Revisión de prueba",
      date: "2026-11-05",
      status: "Pendiente",
    });
    expect(getMaintenanceRecords().some((record) => record.id === "test-maintenance")).toBe(true);
  });
});
