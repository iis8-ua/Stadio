import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { Incident } from "../../types";
import {
  addCenterNotification,
  archiveNotification,
  formatNotificationTime,
  getCenterNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  markNotificationUnread,
  removeNotification,
  resetNotificationCenter,
  restoreNotification,
} from "./notificationCenter";

function incident(overrides: Partial<Incident> = {}): Incident {
  return {
    id: "inc-test",
    title: "Pista 2 con luz fundida",
    description: "La iluminación de la pista no enciende.",
    location: "Pista 2",
    status: "Abierta",
    date: "05 Sep 2026",
    severity: "Alta",
    area: "padel",
    serviceImpact: true,
    notifyClients: true,
    ...overrides,
  };
}

describe("bandeja de notificaciones del centro", () => {
  beforeEach(() => resetNotificationCenter());
  afterEach(() => resetNotificationCenter());

  it("carga las notificaciones semilla para administración y recepción", () => {
    const admin = getCenterNotifications("admin");
    const reception = getCenterNotifications("reception");

    expect(admin.length).toBeGreaterThanOrEqual(5);
    expect(reception.length).toBeGreaterThanOrEqual(5);
    expect(admin.every((item) => !item.read && !item.archived)).toBe(true);
    expect(admin.some((item) => item.category === "classes")).toBe(true);
    expect(admin.some((item) => item.category === "bookings")).toBe(true);
    expect(admin.some((item) => item.category === "sports")).toBe(true);

    const times = admin.map((item) => new Date(item.createdAt).getTime());
    expect(times).toEqual([...times].sort((a, b) => b - a));
  });

  it("marca notificaciones como leídas, no leídas y todas como leídas", () => {
    const [first, second] = getCenterNotifications("admin");
    expect(first).toBeTruthy();

    markNotificationRead(first.id);
    expect(getCenterNotifications("admin").find((item) => item.id === first.id)?.read).toBe(true);

    markNotificationUnread(first.id);
    expect(getCenterNotifications("admin").find((item) => item.id === first.id)?.read).toBe(false);

    markNotificationRead(first.id);
    markNotificationRead(second.id);
    markNotificationUnread(first.id);
    markAllNotificationsRead("admin");
    expect(getCenterNotifications("admin").every((item) => item.read)).toBe(true);
  });

  it("archiva, restaura y elimina notificaciones", () => {
    const target = getCenterNotifications("reception")[0];

    archiveNotification(target.id);
    expect(getCenterNotifications("reception").find((item) => item.id === target.id)?.archived).toBe(true);

    restoreNotification(target.id);
    expect(getCenterNotifications("reception").find((item) => item.id === target.id)?.archived).toBe(false);

    removeNotification(target.id);
    expect(getCenterNotifications("reception").some((item) => item.id === target.id)).toBe(false);
  });

  it("fusiona incidencias activas sin duplicarlas y respeta el estado de lectura", () => {
    const active = incident();
    const resolved = incident({ id: "inc-resolved", status: "Resuelta" });
    const low = incident({
      id: "inc-low",
      title: "Banco suelto",
      location: "Zona pesas",
      area: "sala",
      severity: "Baja",
      date: "07 Sep 2026",
    });

    const list = getCenterNotifications("admin", [active, resolved, low]);
    const incidents = list.filter((item) => item.id.startsWith("incident-"));
    expect(incidents.map((item) => item.id)).toEqual(["incident-inc-low", "incident-inc-test"]);
    const activeItem = incidents.find((item) => item.id === "incident-inc-test");
    expect(activeItem).toMatchObject({
      category: "incidents",
      type: "error",
      title: "Incidencia alta: Pista 2 con luz fundida",
      link: "/admin/facilities",
    });
    expect(incidents.find((item) => item.id === "incident-inc-low")?.type).toBe("info");

    const receptionIncidents = getCenterNotifications("reception", [active]).filter((item) =>
      item.id.startsWith("incident-")
    );
    expect(receptionIncidents[0]?.link).toBeUndefined();

    markNotificationRead("incident-inc-test");
    expect(
      getCenterNotifications("admin", [active]).find((item) => item.id === "incident-inc-test")?.read
    ).toBe(true);
  });

  it("añade notificaciones dinámicas y las filtra por rol destinatario", () => {
    const created = addCenterNotification({
      id: "center-custom-1",
      audienceRoles: ["admin"],
      category: "system",
      type: "info",
      title: "Prueba de aviso",
      description: "Descripción",
      detail: "Detalle",
      createdAt: "2026-12-22T10:00:00.000Z",
    });

    expect(getCenterNotifications("admin").some((item) => item.id === created.id)).toBe(true);
    expect(getCenterNotifications("reception").some((item) => item.id === created.id)).toBe(false);

    removeNotification(created.id);
    expect(getCenterNotifications("admin").some((item) => item.id === created.id)).toBe(false);
  });

  it("formatea tiempos relativos y fechas", () => {
    const now = new Date("2026-12-22T12:00:00.000Z");
    expect(formatNotificationTime("2026-12-22T11:59:40.000Z", now)).toBe("Ahora mismo");
    expect(formatNotificationTime("2026-12-22T11:25:00.000Z", now)).toBe("Hace 35 min");
    expect(formatNotificationTime("2026-12-22T09:00:00.000Z", now)).toBe("Hace 3 h");
    expect(formatNotificationTime("2026-12-20T12:00:00.000Z", now)).toContain("2026");
  });
});
