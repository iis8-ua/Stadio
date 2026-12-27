import { describe, expect, it } from "vitest";
import type { Incident } from "../../types";
import {
  derivesNotifyClients,
  getIncidentArea,
  getIncidentRecipients,
  inferIncidentArea,
  isSevereSeverity,
  recipientsForArea,
  shouldNotifyClients,
} from "./incidents";

function incident(overrides: Partial<Incident> = {}): Incident {
  return {
    id: "inc-test",
    title: "Incidencia de prueba",
    description: "Descripción",
    location: "Polea alta",
    status: "Abierta",
    date: "01 Dic 2026",
    severity: "Alta",
    serviceImpact: true,
    ...overrides,
  };
}

describe("reglas de incidencias", () => {
  it("considera graves Alta y Crítica y deriva el aviso a clientes", () => {
    expect(isSevereSeverity("Baja")).toBe(false);
    expect(isSevereSeverity("Media")).toBe(false);
    expect(isSevereSeverity("Alta")).toBe(true);
    expect(isSevereSeverity("Crítica")).toBe(true);
    expect(derivesNotifyClients("Alta", true)).toBe(true);
    expect(derivesNotifyClients("Crítica", true)).toBe(true);
    expect(derivesNotifyClients("Media", true)).toBe(false);
    expect(derivesNotifyClients("Alta", false)).toBe(false);
  });

  it("infiere el área a partir de la ubicación y el título", () => {
    expect(inferIncidentArea("Pista de pádel 2")).toBe("padel");
    expect(inferIncidentArea("Pista de tenis")).toBe("tenis");
    expect(inferIncidentArea("Sala spinning")).toBe("clases");
    expect(inferIncidentArea("Cinta de correr #3")).toBe("sala");
    expect(inferIncidentArea("Vestuario 2")).toBe("instalaciones");
    expect(inferIncidentArea("Pasillo")).toBe("general");
  });

  it("calcula destinatarios por área y solo incluye clientes si es grave con impacto", () => {
    expect(recipientsForArea("sala", false)).toEqual([
      "admin",
      "maintenance",
      "fitness_instructor",
    ]);
    expect(recipientsForArea("clases", false)).toEqual([
      "admin",
      "maintenance",
      "class_instructor",
    ]);
    expect(recipientsForArea("padel", true)).toEqual([
      "admin",
      "maintenance",
      "sports_monitor",
      "client",
    ]);
    expect(recipientsForArea("instalaciones", false)).toEqual([
      "admin",
      "maintenance",
    ]);
  });

  it("no notifica a clientes incidencias resueltas o no graves", () => {
    expect(shouldNotifyClients(incident({ severity: "Media" }))).toBe(false);
    expect(shouldNotifyClients(incident({ serviceImpact: false }))).toBe(false);
    expect(shouldNotifyClients(incident({ status: "Resuelta" }))).toBe(false);
    expect(shouldNotifyClients(incident({ notifyClients: false }))).toBe(true);
  });

  it("usa el área guardada y los destinatarios completos de la incidencia", () => {
    const saved = incident({ area: "tenis", severity: "Crítica", serviceImpact: true });
    expect(getIncidentArea(saved)).toBe("tenis");
    expect(getIncidentRecipients(saved)).toEqual([
      "admin",
      "maintenance",
      "sports_monitor",
      "client",
    ]);
  });
});
