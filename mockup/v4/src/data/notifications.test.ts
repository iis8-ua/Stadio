import { describe, expect, it } from "vitest";
import { buildNotifications } from "./notifications";
import { severityVariant, shouldNotifyClients } from "../features/facilities/incidents";
import type { Incident } from "../types";

function incident(overrides: Partial<Incident> = {}): Incident {
  return {
    id: "incident-1",
    title: "Cinta 3 no arranca",
    description: "La máquina no responde.",
    location: "Cinta de correr #3",
    status: "Abierta",
    date: "02 Nov 2026",
    severity: "Alta",
    serviceImpact: true,
    notifyClients: true,
    ...overrides,
  };
}

describe("incident notifications", () => {
  it("solo comunica al cliente incidencias de servicio activas", () => {
    const visible = incident();
    const internal = incident({
      id: "incident-2",
      severity: "Baja",
      serviceImpact: false,
      notifyClients: true,
    });
    const resolved = incident({
      id: "incident-3",
      status: "Resuelta",
      resolvedAt: "02 Nov 2026",
    });

    expect(shouldNotifyClients(visible)).toBe(true);
    expect(shouldNotifyClients(internal)).toBe(false);
    expect(shouldNotifyClients(resolved)).toBe(false);

    const client = buildNotifications("client", [visible, internal, resolved]);
    const clientIncidentIds = client
      .filter((notification) => notification.id.startsWith("incident-"))
      .map((notification) => notification.id);
    expect(clientIncidentIds).toEqual(["incident-incident-1"]);
  });

  it("mantiene las incidencias activas para administración, incluidas las internas", () => {
    const visible = incident();
    const internal = incident({
      id: "incident-2",
      severity: "Baja",
      serviceImpact: false,
      notifyClients: true,
    });
    const resolved = incident({ id: "incident-3", status: "Resuelta" });

    const admin = buildNotifications("admin", [visible, internal, resolved]);
    const ids = admin
      .filter((notification) => notification.id.startsWith("incident-"))
      .map((notification) => notification.id);
    expect(ids).toContain("incident-incident-1");
    expect(ids).toContain("incident-incident-2");
    expect(ids).not.toContain("incident-incident-3");
  });

  it("enruta las incidencias al perfil docente correspondiente y solo las graves a clientes", () => {
    const sala = incident({
      id: "sala",
      location: "Polea alta",
      area: "sala",
      severity: "Media",
      serviceImpact: false,
      notifyClients: true,
    });
    const clases = incident({
      id: "clases",
      location: "Sala spinning",
      area: "clases",
      severity: "Baja",
      serviceImpact: false,
    });
    const padel = incident({
      id: "padel",
      location: "Pista 1",
      area: "padel",
      severity: "Crítica",
      serviceImpact: true,
    });
    const tenis = incident({
      id: "tenis",
      location: "Pista de tenis",
      area: "tenis",
      severity: "Alta",
      serviceImpact: false,
    });
    const all = [sala, clases, padel, tenis];

    expect(shouldNotifyClients(sala)).toBe(false);
    expect(shouldNotifyClients(padel)).toBe(true);
    expect(shouldNotifyClients(tenis)).toBe(false);

    const clientIds = buildNotifications("client", all)
      .filter((item) => item.id.startsWith("incident-"))
      .map((item) => item.id);
    expect(clientIds).toEqual(["incident-padel"]);

    const fitnessIds = buildNotifications("trainer", all, undefined, null, [], "fitness_instructor")
      .filter((item) => item.id.startsWith("incident-"))
      .map((item) => item.id);
    expect(fitnessIds).toEqual(["incident-sala"]);

    const classIds = buildNotifications("trainer", all, undefined, null, [], "class_instructor")
      .filter((item) => item.id.startsWith("incident-"))
      .map((item) => item.id);
    expect(classIds).toEqual(["incident-clases"]);

    const sportsIds = buildNotifications("trainer", all, undefined, null, [], "sports_monitor")
      .filter((item) => item.id.startsWith("incident-"))
      .map((item) => item.id);
    expect(sportsIds).toEqual(["incident-padel", "incident-tenis"]);

    const adminIds = buildNotifications("admin", all)
      .filter((item) => item.id.startsWith("incident-"))
      .map((item) => item.id);
    expect(adminIds).toHaveLength(4);

    const maintenanceIds = buildNotifications("maintenance", all)
      .filter((item) => item.id.startsWith("incident-"))
      .map((item) => item.id);
    expect(maintenanceIds).toHaveLength(4);
  });

  it("traduce la gravedad a variantes visuales", () => {
    expect(severityVariant("Crítica")).toBe("error");
    expect(severityVariant("Alta")).toBe("warning");
    expect(severityVariant("Media")).toBe("info");
    expect(severityVariant("Baja")).toBe("neutral");
  });
});
