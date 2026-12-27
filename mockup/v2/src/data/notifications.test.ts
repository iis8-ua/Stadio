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

  it("mantiene las incidencias activas para el personal, incluidas las internas", () => {
    const visible = incident();
    const internal = incident({
      id: "incident-2",
      severity: "Baja",
      serviceImpact: false,
      notifyClients: true,
    });
    const resolved = incident({ id: "incident-3", status: "Resuelta" });

    const staff = buildNotifications("trainer", [visible, internal, resolved]);
    const ids = staff
      .filter((notification) => notification.id.startsWith("incident-"))
      .map((notification) => notification.id);
    expect(ids).toContain("incident-incident-1");
    expect(ids).toContain("incident-incident-2");
    expect(ids).not.toContain("incident-incident-3");
  });

  it("traduce la gravedad a variantes visuales", () => {
    expect(severityVariant("Crítica")).toBe("error");
    expect(severityVariant("Alta")).toBe("warning");
    expect(severityVariant("Media")).toBe("info");
    expect(severityVariant("Baja")).toBe("neutral");
  });
});
